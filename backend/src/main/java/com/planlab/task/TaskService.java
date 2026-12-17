package com.planlab.task;

import com.planlab.project.ProjectRole;
import com.planlab.project.ProjectService;
import com.planlab.user.CurrentUser;
import com.planlab.user.ForbiddenException;
import com.planlab.user.UserService;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules of the tasks. The controller only handles HTTP and calls this service.
 *
 * Rules:
 * - the project must exist if provided, and be active to create or change its tasks (PJ_5);
 * - an ARCHIVED task can no longer be changed (neither its data nor its status), but it can be deleted;
 * - a flexible date needs a start date and an end date not before it, a fixed date has no end date;
 * - a link joins two different existing tasks, and a fixed link has a gap in days.
 * Moving the linked tasks when a date changes is not handled yet: the links are only stored.
 *
 * Access rules: see TaskRules. A task the user cannot see gives 404.
 * Assignment (TE_5): accepted experimental tasks only, active technical team members only,
 * at least the minimum staff of the task.
 */
@Service
@Transactional(readOnly = true)
public class TaskService {

    private final TaskRepository tasks;
    private final TaskLinkRepository links;
    private final ProjectService projects;
    private final UserService users;

    TaskService(TaskRepository tasks, TaskLinkRepository links, ProjectService projects, UserService users) {
        this.tasks = tasks;
        this.links = links;
        this.projects = projects;
        this.users = users;
    }

    public List<TaskResponse> findAll(CurrentUser user) {
        // One query for all the links and one for all the assignments, to avoid queries per task
        List<TaskLink> allLinks = links.findAll();
        Map<Long, List<Long>> assignees = new HashMap<>();
        for (TaskRepository.AssignmentRow row : tasks.findAllAssignments()) {
            assignees.computeIfAbsent(row.getTaskId(), id -> new ArrayList<>()).add(row.getUserId());
        }
        Map<Long, ProjectRole> roles = user.admin() ? Map.of() : projects.rolesOf(user);
        return tasks.findAll(Sort.by("id")).stream()
                .filter(task -> TaskRules.canSee(
                        user,
                        roleIn(roles, task),
                        assignees.getOrDefault(task.getId(), List.of()).contains(user.id()),
                        task.isExperimental()))
                .map(task -> TaskResponse.from(
                        task, linksOf(allLinks, task.getId()), assignees.getOrDefault(task.getId(), List.of())))
                .toList();
    }

    public TaskResponse get(Long id, CurrentUser user) {
        return response(findVisible(id, user));
    }

    /** TG_1, TE_1. An experimental task starts on hold (CREATED) unless the technical manager creates it. */
    @Transactional
    public TaskResponse create(TaskRequest request, CurrentUser user) {
        if (request.projectId() != null) {
            projects.checkActive(request.projectId());
        }
        ProjectRole role = roleOf(request.projectId(), user);
        TaskRules.checkEdit(user, role, request.experimental());
        TaskRules.checkStatusChange(user, role, false, request.experimental(), Task.Status.CREATED, statusOf(request));
        Task task = new Task();
        apply(request, task);
        tasks.save(task);
        replaceLinks(task.getId(), request.links());
        return response(task);
    }

    /** TG_3, TE_4. The rights are checked on the task as it is and as it will be. */
    @Transactional
    public TaskResponse update(Long id, TaskRequest request, CurrentUser user) {
        Task task = findVisible(id, user);
        checkNotArchived(task);
        checkProjectActive(task.getProjectId());
        ProjectRole role = roleOf(task.getProjectId(), user);
        TaskRules.checkEdit(user, role, task.isExperimental());
        ProjectRole newRole = role;
        if (!Objects.equals(task.getProjectId(), request.projectId())) {
            checkProjectActive(request.projectId());
            newRole = roleOf(request.projectId(), user);
        }
        TaskRules.checkEdit(user, newRole, request.experimental());
        boolean assigned = isAssigned(id, user);
        TaskRules.checkStatusChange(
                user, newRole, assigned, request.experimental(), task.getStatus(), statusOf(request));
        apply(request, task);
        if (request.links() != null) {
            replaceLinks(id, request.links());
        }
        return response(task);
    }

    /** TG_4, TE_3, T_3. */
    @Transactional
    public TaskResponse changeStatus(Long id, Task.Status status, CurrentUser user) {
        Task task = findVisible(id, user);
        checkNotArchived(task);
        checkProjectActive(task.getProjectId());
        TaskRules.checkStatusChange(
                user, roleOf(task.getProjectId(), user), isAssigned(id, user),
                task.isExperimental(), task.getStatus(), status);
        task.setStatus(status);
        return response(task);
    }

    /** T_1, TG_2, TE_2. The links and assignments are deleted by the database (ON DELETE CASCADE). */
    @Transactional
    public void delete(Long id, CurrentUser user) {
        Task task = findVisible(id, user);
        if (!user.admin()) {
            checkProjectActive(task.getProjectId());
        }
        TaskRules.checkDelete(user, roleOf(task.getProjectId(), user), task.isExperimental(), task.getStatus());
        tasks.delete(task);
    }

    /** TE_5: replaces the technical team members assigned to an accepted experimental task. */
    @Transactional
    public TaskResponse assign(Long id, List<Long> userIds, CurrentUser user) {
        TaskRules.checkAssign(user);
        Task task = findAssignable(id);
        Set<Long> wanted = new LinkedHashSet<>(userIds);
        if (wanted.contains(null)) {
            throw new InvalidTaskException("A user id is missing");
        }
        if (!wanted.isEmpty() && wanted.size() < task.getMinStaff()) {
            throw new InvalidTaskException("This task needs at least " + task.getMinStaff() + " people");
        }
        wanted.forEach(this::checkTechnicalMember);
        tasks.clearAssignees(id);
        wanted.forEach(userId -> tasks.assign(id, userId));
        return response(task);
    }

    /** T_4: an assigned technical team member gives their place to another one. */
    @Transactional
    public TaskResponse exchange(Long id, Long toUserId, CurrentUser user) {
        Task task = findAssignable(id);
        if (!isAssigned(id, user)) {
            throw new ForbiddenException("Only a technical team member assigned to this task can exchange it");
        }
        if (toUserId.equals(user.id())) {
            throw new InvalidTaskException("Choose another technical team member");
        }
        checkTechnicalMember(toUserId);
        if (tasks.findAssigneeIds(id).contains(toUserId)) {
            throw new TaskStateException("This person is already assigned to the task");
        }
        tasks.unassign(id, user.id());
        tasks.assign(id, toUserId);
        // The notifications of T_4 (technical manager and both members) are not handled yet
        return response(task);
    }

    private TaskResponse response(Task task) {
        return TaskResponse.from(task, links.findByTask(task.getId()), tasks.findAssigneeIds(task.getId()));
    }

    private static List<TaskLink> linksOf(List<TaskLink> all, Long taskId) {
        return all.stream()
                .filter(link -> link.getBeforeTaskId().equals(taskId)
                        || link.getAfterTaskId().equals(taskId))
                .toList();
    }

    private Task find(Long id) {
        return tasks.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    /** A task the user cannot see is answered as unknown (404), to not reveal that it exists. */
    private Task findVisible(Long id, CurrentUser user) {
        Task task = find(id);
        boolean visible = TaskRules.canSee(
                user, roleOf(task.getProjectId(), user), isAssigned(id, user), task.isExperimental());
        if (!visible) {
            throw new TaskNotFoundException(id);
        }
        return task;
    }

    /** An experimental task accepted by the technical manager, in an active project. */
    private Task findAssignable(Long id) {
        Task task = find(id);
        if (!task.isExperimental()) {
            throw new InvalidTaskException("Only an experimental task is assigned to the technical team");
        }
        if (task.getStatus() != Task.Status.VALIDATED && task.getStatus() != Task.Status.IN_PROGRESS) {
            throw new TaskStateException("The task must be validated before it is assigned");
        }
        checkProjectActive(task.getProjectId());
        return task;
    }

    private void checkTechnicalMember(Long userId) {
        boolean technical = users.findActive(userId).map(CurrentUser::technical).orElse(false);
        if (!technical) {
            throw new InvalidTaskException("User " + userId + " is not an active technical team member");
        }
    }

    private ProjectRole roleOf(Long projectId, CurrentUser user) {
        return projectId == null ? null : projects.roleOf(projectId, user).orElse(null);
    }

    private static ProjectRole roleIn(Map<Long, ProjectRole> roles, Task task) {
        return task.getProjectId() == null ? null : roles.get(task.getProjectId());
    }

    private boolean isAssigned(Long taskId, CurrentUser user) {
        return tasks.findAssigneeIds(taskId).contains(user.id());
    }

    private void checkProjectActive(Long projectId) {
        if (projectId != null) {
            projects.checkActive(projectId);
        }
    }

    private static void checkNotArchived(Task task) {
        if (task.getStatus() == Task.Status.ARCHIVED) {
            throw new TaskArchivedException(task.getId());
        }
    }

    private static Task.Status statusOf(TaskRequest request) {
        return request.status() != null ? request.status() : Task.Status.CREATED;
    }

    private void apply(TaskRequest request, Task task) {
        if (request.projectId() != null) {
            projects.checkExists(request.projectId());
        }
        checkDates(request);
        task.setName(request.name());
        task.setDescription(request.description());
        task.setExperimental(request.experimental());
        task.setActivityType(request.activityType());
        task.setEstimatedDurationDays(request.estimatedDurationDays());
        task.setScheduledDate(request.scheduledDate());
        task.setDateFlexible(request.dateFlexible());
        task.setLatestDate(request.latestDate());
        task.setStatus(statusOf(request));
        task.setMinStaff(request.minStaff() != null ? request.minStaff() : 1);
        task.setProjectId(request.projectId());
    }

    private static void checkDates(TaskRequest request) {
        if (!request.dateFlexible()) {
            if (request.latestDate() != null) {
                throw new InvalidTaskException("An end date needs a flexible date");
            }
            return;
        }
        if (request.scheduledDate() == null || request.latestDate() == null) {
            throw new InvalidTaskException("A flexible date needs a start date and an end date");
        }
        if (request.latestDate().isBefore(request.scheduledDate())) {
            throw new InvalidTaskException("The end date must not be before the start date");
        }
    }

    /** Replaces every link of the task (on either side) with the given ones. */
    private void replaceLinks(Long taskId, List<LinkRequest> requested) {
        List<LinkRequest> wanted = requested == null ? List.of() : requested;
        checkLinks(taskId, wanted);
        links.deleteByTask(taskId);
        List<TaskLink> created =
                wanted.stream().map(link -> toLink(taskId, link)).toList();
        links.saveAll(created);
    }

    private void checkLinks(Long taskId, List<LinkRequest> wanted) {
        Set<Long> linkedIds = new HashSet<>();
        for (LinkRequest link : wanted) {
            if (link.taskId().equals(taskId)) {
                throw new InvalidTaskException("A task cannot be linked to itself");
            }
            if (!linkedIds.add(link.taskId())) {
                throw new InvalidTaskException("Task " + link.taskId() + " is linked twice");
            }
            if (!link.flexible() && link.gapDays() == null) {
                throw new InvalidTaskException("A fixed link needs a gap in days");
            }
        }
        if (tasks.findAllById(linkedIds).size() != linkedIds.size()) {
            throw new InvalidTaskException("A linked task does not exist");
        }
    }

    private static TaskLink toLink(Long taskId, LinkRequest link) {
        Long before = link.direction() == LinkDirection.BEFORE ? link.taskId() : taskId;
        Long after = link.direction() == LinkDirection.BEFORE ? taskId : link.taskId();
        // A flexible link only keeps the order: its gap is ignored
        return new TaskLink(before, after, link.flexible(), link.flexible() ? null : link.gapDays());
    }
}
