package com.planlab.task;

import com.planlab.project.ProjectService;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules of the tasks. The controller only handles HTTP and calls this service.
 *
 * Rules:
 * - the project must exist if provided;
 * - an ARCHIVED task can no longer be changed (neither its data nor its status), but it can be deleted;
 * - a flexible date needs a start date and an end date not before it, a fixed date has no end date;
 * - a link joins two different existing tasks, and a fixed link has a gap in days.
 * Moving the linked tasks when a date changes is not handled yet: the links are only stored.
 */
@Service
@Transactional(readOnly = true)
public class TaskService {

    private final TaskRepository tasks;
    private final TaskLinkRepository links;
    private final ProjectService projects;

    TaskService(TaskRepository tasks, TaskLinkRepository links, ProjectService projects) {
        this.tasks = tasks;
        this.links = links;
        this.projects = projects;
    }

    public List<TaskResponse> findAll() {
        // One query for all the links, to avoid one query per task
        List<TaskLink> allLinks = links.findAll();
        return tasks.findAll(Sort.by("id")).stream()
                .map(task -> TaskResponse.from(task, linksOf(allLinks, task.getId())))
                .toList();
    }

    public TaskResponse get(Long id) {
        return response(find(id));
    }

    @Transactional
    public TaskResponse create(TaskRequest request) {
        Task task = new Task();
        apply(request, task);
        tasks.save(task);
        replaceLinks(task.getId(), request.links());
        return response(task);
    }

    @Transactional
    public TaskResponse update(Long id, TaskRequest request) {
        Task task = findModifiable(id);
        apply(request, task);
        if (request.links() != null) {
            replaceLinks(id, request.links());
        }
        return response(task);
    }

    @Transactional
    public TaskResponse changeStatus(Long id, Task.Status status) {
        Task task = findModifiable(id);
        task.setStatus(status);
        return response(task);
    }

    @Transactional
    public void delete(Long id) {
        // The links of the task are deleted by the database (ON DELETE CASCADE)
        tasks.delete(find(id));
    }

    private TaskResponse response(Task task) {
        return TaskResponse.from(task, links.findByTask(task.getId()));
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

    private Task findModifiable(Long id) {
        Task task = find(id);
        if (task.getStatus() == Task.Status.ARCHIVED) {
            throw new TaskArchivedException(id);
        }
        return task;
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
        task.setStatus(request.status() != null ? request.status() : Task.Status.CREATED);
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
