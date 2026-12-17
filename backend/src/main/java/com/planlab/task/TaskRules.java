package com.planlab.task;

import com.planlab.project.ProjectRole;
import com.planlab.user.CurrentUser;
import com.planlab.user.ForbiddenException;
import java.util.Set;

/**
 * Who can do what on a task (CDCF 2.4). Pure functions, without database access, used by TaskService.
 * role is the role of the user in the project of the task, or null if they are not a member.
 * assigned is true if the user is assigned to the task.
 *
 * Management tasks (experimental = false):
 * - seen by the members of the project and the administrators;
 * - created and changed by the owner, the managers and the collaborators (TG_1, TG_3, TG_4);
 * - deleted, cancelled or archived by the owner and the managers (TG_2).
 * Experimental tasks:
 * - seen by everybody (PL_6: the experimental planning is shared);
 * - created and changed by the owner, the managers and the technical manager (TE_1, TE_4);
 * - validated, refused, put back on hold, cancelled or archived by the technical manager only (TE_3);
 * - started and finished by the technical manager and the assigned technical team members (T_3);
 * - deleted by the technical manager, or by the owner and the managers while not accepted yet (TE_2).
 * Administrators can do everything (T_1).
 */
final class TaskRules {

    /** Statuses only the technical manager gives to an experimental task. */
    private static final Set<Task.Status> TECH_MANAGER_STATUSES = Set.of(
            Task.Status.CREATED, Task.Status.VALIDATED, Task.Status.REFUSED,
            Task.Status.CANCELLED, Task.Status.ARCHIVED);

    /** Statuses of an experimental task that has been accepted and can be started or finished. */
    private static final Set<Task.Status> ACCEPTED = Set.of(
            Task.Status.VALIDATED, Task.Status.IN_PROGRESS, Task.Status.DONE);

    /** Statuses of an experimental task the owner and the managers can still delete (TE_2). */
    private static final Set<Task.Status> NOT_ACCEPTED_YET = Set.of(Task.Status.CREATED, Task.Status.REFUSED);

    private TaskRules() {}

    static boolean canSee(CurrentUser user, ProjectRole role, boolean assigned, boolean experimental) {
        return user.admin() || experimental || role != null || assigned;
    }

    static boolean canEdit(CurrentUser user, ProjectRole role, boolean experimental) {
        if (user.admin()) {
            return true;
        }
        if (experimental) {
            return user.techManager() || (role != null && role.managesProject());
        }
        return role != null && role.editsManagementTasks();
    }

    static void checkEdit(CurrentUser user, ProjectRole role, boolean experimental) {
        if (!canEdit(user, role, experimental)) {
            throw new ForbiddenException(experimental
                    ? "Only the owner, a manager or the technical manager can change an experimental task"
                    : "Only a member of the project can change its management tasks");
        }
    }

    static void checkDelete(CurrentUser user, ProjectRole role, boolean experimental, Task.Status status) {
        if (user.admin() || (experimental && user.techManager())) {
            return;
        }
        boolean manages = role != null && role.managesProject();
        if (!manages) {
            throw new ForbiddenException("Only the owner or a manager of the project can delete this task");
        }
        if (experimental && !NOT_ACCEPTED_YET.contains(status)) {
            throw new TaskStateException(
                    "An accepted experimental task can only be deleted by the technical manager");
        }
    }

    /** Checks a status change. Keeping the same status is always allowed. */
    static void checkStatusChange(
            CurrentUser user, ProjectRole role, boolean assigned, boolean experimental,
            Task.Status from, Task.Status to) {
        if (to == null || to == from || user.admin()) {
            return;
        }
        if (experimental) {
            checkExperimentalStatus(user, assigned, from, to);
        } else {
            checkManagementStatus(role, to);
        }
    }

    private static void checkExperimentalStatus(CurrentUser user, boolean assigned, Task.Status from, Task.Status to) {
        if (TECH_MANAGER_STATUSES.contains(to)) {
            if (!user.techManager()) {
                throw new ForbiddenException("Only the technical manager can give this status to an experimental task");
            }
            return;
        }
        // IN_PROGRESS or DONE
        if (!user.techManager() && !(assigned && user.technical())) {
            throw new ForbiddenException("Only an assigned technical team member can update this intervention");
        }
        if (!ACCEPTED.contains(from)) {
            throw new TaskStateException("An experimental task must be validated before it starts");
        }
    }

    private static void checkManagementStatus(ProjectRole role, Task.Status to) {
        switch (to) {
            case VALIDATED, REFUSED -> throw new InvalidTaskException(
                    "Only an experimental task can be validated or refused");
            case CANCELLED, ARCHIVED -> {
                if (role == null || !role.managesProject()) {
                    throw new ForbiddenException("Only the owner or a manager can cancel or archive this task");
                }
            }
            default -> {
                if (role == null || !role.editsManagementTasks()) {
                    throw new ForbiddenException("Only a member of the project can change its management tasks");
                }
            }
        }
    }

    /** TE_5: assigning is reserved to the technical manager and the administrators. */
    static void checkAssign(CurrentUser user) {
        if (!user.admin() && !user.techManager()) {
            throw new ForbiddenException("Only the technical manager can assign an experimental task");
        }
    }
}
