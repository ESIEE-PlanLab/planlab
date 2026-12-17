package com.planlab.project;

import com.planlab.user.CurrentUser;
import com.planlab.user.ForbiddenException;
import com.planlab.user.UserConflictException;
import com.planlab.user.UserService;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules for projects and their members (CDCF PJ_1 to PJ_8, PL_1).
 *
 * Access rules (CDCF 2.4):
 * - every user can create a project and becomes its owner (PJ_3);
 * - a project is only visible by its members and by the administrators; a hidden project gives 404;
 * - the owner and the managers change the project, its status and its members (PJ_4, PJ_5, PJ_7, PJ_8);
 * - only an administrator deletes a project (PJ_1);
 * - a project that is not active can no longer be changed, only its status (PJ_5).
 */
@Service
@Transactional(readOnly = true)
public class ProjectService {

    /** PJ_5: a paused project can be resumed; a closed project can only be archived. */
    private static final Map<Project.Status, Set<Project.Status>> NEXT_STATUSES = new EnumMap<>(Map.of(
            Project.Status.ACTIVE, Set.of(Project.Status.PAUSED, Project.Status.CLOSED, Project.Status.ARCHIVED),
            Project.Status.PAUSED, Set.of(Project.Status.ACTIVE, Project.Status.CLOSED, Project.Status.ARCHIVED),
            Project.Status.CLOSED, Set.of(Project.Status.ARCHIVED),
            Project.Status.ARCHIVED, Set.of()));

    private final ProjectRepository projects;
    private final UserService users;

    ProjectService(ProjectRepository projects, UserService users) {
        this.projects = projects;
        this.users = users;
    }

    public List<ProjectResponse> findAll(CurrentUser user) {
        List<Project> visible = user.admin() ? projects.findAll(Sort.by("id")) : projects.findByMember(user.id());
        return visible.stream().map(ProjectResponse::from).toList();
    }

    /** PL_1: the projects of the user, with their role. */
    public List<MyProjectResponse> findMine(CurrentUser user) {
        Map<Long, ProjectRole> roles = rolesOf(user);
        return projects.findByMember(user.id()).stream()
                .map(project -> new MyProjectResponse(ProjectResponse.from(project), roles.get(project.getId())))
                .toList();
    }

    public ProjectResponse get(Long id, CurrentUser user) {
        return ProjectResponse.from(findVisible(id, user));
    }

    /** PJ_3: the name must not be used by another project; the creator becomes the owner. */
    @Transactional
    public ProjectResponse create(ProjectRequest request, CurrentUser user) {
        if (projects.existsByNameIgnoreCase(request.name().trim())) {
            throw new ProjectConflictException("A project already has this name");
        }
        var project = new Project();
        apply(request, project);
        projects.save(project);
        projects.addMember(project.getId(), user.id(), ProjectRole.OWNER.name());
        return ProjectResponse.from(project);
    }

    /** PJ_4. A status given here follows the same rules as PATCH /status. */
    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request, CurrentUser user) {
        Project project = findVisible(id, user);
        checkManages(id, user);
        checkActive(project);
        if (projects.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ProjectConflictException("A project already has this name");
        }
        if (request.status() != null && request.status() != project.getStatus()) {
            checkTransition(project.getStatus(), request.status());
        }
        apply(request, project);
        return ProjectResponse.from(project);
    }

    /** PJ_5: pause, resume, close or archive. The archive file (PJ_6) is not produced yet. */
    @Transactional
    public ProjectResponse changeStatus(Long id, Project.Status status, CurrentUser user) {
        Project project = findVisible(id, user);
        checkManages(id, user);
        checkTransition(project.getStatus(), status);
        project.setStatus(status);
        return ProjectResponse.from(project);
    }

    /** PJ_1: administrators only. A project that still has tasks cannot be deleted (409). */
    @Transactional
    public void delete(Long id, CurrentUser user) {
        if (!user.admin()) {
            throw new ForbiddenException("Only an administrator can delete a project");
        }
        Project project = find(id);
        if (projects.hasTasks(id)) {
            throw new ProjectHasTasksException(id);
        }
        // The members are deleted by the database (ON DELETE CASCADE)
        projects.delete(project);
    }

    public List<MemberResponse> members(Long id, CurrentUser user) {
        findVisible(id, user);
        return projects.findMembers(id).stream().map(MemberResponse::from).toList();
    }

    /** PJ_7: the person must have an active account and not already be a member. There is one owner. */
    @Transactional
    public MemberResponse addMember(Long id, MemberRequest request, CurrentUser user) {
        Project project = findVisible(id, user);
        checkManages(id, user);
        checkActive(project);
        ProjectRole role = request.role() != null ? request.role() : ProjectRole.COLLABORATOR;
        if (role == ProjectRole.OWNER) {
            throw new ProjectConflictException("A project has only one owner");
        }
        CurrentUser added = users.findActive(request.userId())
                .orElseThrow(() -> new UserConflictException("This account does not exist or is disabled"));
        if (projects.findRole(id, added.id()).isPresent()) {
            throw new ProjectConflictException("This person is already a member of the project");
        }
        projects.addMember(id, added.id(), role.name());
        return new MemberResponse(added.id(), added.email(), added.firstName(), added.lastName(), role);
    }

    /** A collaborator can become manager, and the reverse. The owner keeps their role. */
    @Transactional
    public MemberResponse changeMemberRole(Long id, Long userId, ProjectRole role, CurrentUser user) {
        Project project = findVisible(id, user);
        checkManages(id, user);
        checkActive(project);
        ProjectRole current = memberRole(id, userId);
        if (current == ProjectRole.OWNER || role == ProjectRole.OWNER) {
            throw new ProjectConflictException("The owner of a project cannot be changed");
        }
        projects.updateMemberRole(id, userId, role.name());
        return projects.findMembers(id).stream()
                .filter(member -> member.getUserId().equals(userId))
                .findFirst()
                .map(MemberResponse::from)
                .orElseThrow(() -> new ProjectMemberNotFoundException(id, userId));
    }

    /** PJ_8: the account of the person is not changed. The owner cannot be removed. */
    @Transactional
    public void removeMember(Long id, Long userId, CurrentUser user) {
        Project project = findVisible(id, user);
        checkManages(id, user);
        checkActive(project);
        if (memberRole(id, userId) == ProjectRole.OWNER) {
            throw new ProjectConflictException("The owner cannot be removed from the project");
        }
        projects.removeMember(id, userId);
    }

    /** Throws ProjectNotFoundException (404) if no project has this id. Used by TaskService. */
    public void checkExists(Long id) {
        if (!projects.existsById(id)) {
            throw new ProjectNotFoundException(id);
        }
    }

    /** 404 if the project does not exist, 409 if it is not active. Used by TaskService. */
    public void checkActive(Long id) {
        checkActive(find(id));
    }

    /** Role of the user in the project, empty if they are not a member. Used by TaskService. */
    public Optional<ProjectRole> roleOf(Long projectId, CurrentUser user) {
        return projects.findRole(projectId, user.id()).map(ProjectRole::valueOf);
    }

    /** Role of the user in each of their projects. Used by TaskService to filter the tasks. */
    public Map<Long, ProjectRole> rolesOf(CurrentUser user) {
        Map<Long, ProjectRole> roles = new HashMap<>();
        for (ProjectRepository.MembershipRow row : projects.findMemberships(user.id())) {
            roles.put(row.getProjectId(), ProjectRole.valueOf(row.getRole()));
        }
        return roles;
    }

    private Project find(Long id) {
        return projects.findById(id).orElseThrow(() -> new ProjectNotFoundException(id));
    }

    /** A project the user cannot see is answered as unknown (404), to not reveal that it exists. */
    private Project findVisible(Long id, CurrentUser user) {
        Project project = find(id);
        if (!user.admin() && roleOf(id, user).isEmpty()) {
            throw new ProjectNotFoundException(id);
        }
        return project;
    }

    private void checkManages(Long id, CurrentUser user) {
        boolean manages = user.admin() || roleOf(id, user).map(ProjectRole::managesProject).orElse(false);
        if (!manages) {
            throw new ForbiddenException("Only the owner or a manager of the project can do this");
        }
    }

    private ProjectRole memberRole(Long projectId, Long userId) {
        return projects.findRole(projectId, userId)
                .map(ProjectRole::valueOf)
                .orElseThrow(() -> new ProjectMemberNotFoundException(projectId, userId));
    }

    /** CDCF PJ_5: a project can only be changed while it is active. */
    private static void checkActive(Project project) {
        if (project.getStatus() != Project.Status.ACTIVE) {
            throw new ProjectNotActiveException(project.getId());
        }
    }

    private static void checkTransition(Project.Status from, Project.Status to) {
        if (from == to) {
            throw new ProjectConflictException("The project already has this status");
        }
        if (!NEXT_STATUSES.get(from).contains(to)) {
            throw new ProjectConflictException("A " + from + " project cannot become " + to);
        }
    }

    private static void apply(ProjectRequest request, Project project) {
        project.setName(request.name().trim());
        project.setDescription(request.description());
        if (request.status() != null) {
            project.setStatus(request.status());
        }
        project.setStartedDate(request.startedDate());
        project.setEstimatedDurationDays(request.estimatedDurationDays());
    }
}
