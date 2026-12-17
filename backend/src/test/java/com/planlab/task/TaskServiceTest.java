package com.planlab.task;

import static com.planlab.TestUsers.ADMIN;
import static com.planlab.TestUsers.RESEARCHER;
import static com.planlab.TestUsers.TECHNICIAN;
import static com.planlab.TestUsers.TECH_MANAGER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.planlab.project.ProjectNotFoundException;
import com.planlab.project.ProjectRole;
import com.planlab.project.ProjectService;
import com.planlab.user.ForbiddenException;
import com.planlab.user.UserService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests of the business rules of TaskService.
 * No Spring and no database: the repositories and the other services are replaced by Mockito mocks.
 * The first tests run as an administrator, who has every right, to test the rules of the tasks alone.
 * The last ones check the access rules of the CDCF (see TaskRules).
 */
class TaskServiceTest {

    private static final long PROJECT_ID = 5L;

    private TaskRepository tasks;
    private TaskLinkRepository links;
    private ProjectService projects;
    private UserService users;
    private TaskService service;

    @BeforeEach
    void setUp() {
        tasks = mock(TaskRepository.class);
        links = mock(TaskLinkRepository.class);
        projects = mock(ProjectService.class);
        users = mock(UserService.class);
        service = new TaskService(tasks, links, projects, users);
    }

    // Rules of the tasks

    @Test
    void appliesTheDefaultValuesOnCreation() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        TaskResponse created = service.create(request("Task"), ADMIN);

        assertThat(created.status()).isEqualTo(Task.Status.CREATED);
        assertThat(created.minStaff()).isEqualTo(1);
    }

    @Test
    void changesTheStatusOfATask() {
        when(tasks.findById(1L)).thenReturn(Optional.of(experimentalTask(Task.Status.CREATED, null)));

        TaskResponse changed = service.changeStatus(1L, Task.Status.VALIDATED, ADMIN);

        assertThat(changed.status()).isEqualTo(Task.Status.VALIDATED);
    }

    @Test
    void refusesToChangeAnArchivedTask() {
        when(tasks.findById(1L)).thenReturn(Optional.of(task(Task.Status.ARCHIVED)));

        assertThatThrownBy(() -> service.changeStatus(1L, Task.Status.CREATED, ADMIN))
            .isInstanceOf(TaskArchivedException.class);
        assertThatThrownBy(() -> service.update(1L, request("New name"), ADMIN))
            .isInstanceOf(TaskArchivedException.class);
    }

    @Test
    void reportsAnUnknownTask() {
        when(tasks.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(42L, ADMIN)).isInstanceOf(TaskNotFoundException.class);
        assertThatThrownBy(() -> service.delete(42L, ADMIN)).isInstanceOf(TaskNotFoundException.class);
        verify(tasks, never()).delete(any(Task.class));
    }

    @Test
    void rejectsAFlexibleDateWithoutEndDate() {
        TaskRequest flexible = withDates(LocalDate.now(), true, null);

        assertThatThrownBy(() -> service.create(flexible, ADMIN)).isInstanceOf(InvalidTaskException.class);
        verify(tasks, never()).save(any(Task.class));
    }

    @Test
    void rejectsAnEndDateBeforeTheStartDate() {
        LocalDate start = LocalDate.of(2027, 3, 12);
        TaskRequest backwards = withDates(start, true, start.minusDays(1));

        assertThatThrownBy(() -> service.create(backwards, ADMIN)).isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsAnEndDateOnAFixedDate() {
        TaskRequest fixed = withDates(LocalDate.now(), false, LocalDate.now());

        assertThatThrownBy(() -> service.create(fixed, ADMIN)).isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsALinkToAnUnknownTask() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));
        when(tasks.findAllById(any())).thenReturn(List.of());

        assertThatThrownBy(() -> service.create(
            withLinks(new LinkRequest(99L, LinkDirection.BEFORE, true, null)), ADMIN))
            .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsAFixedLinkWithoutGap() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        assertThatThrownBy(() -> service.create(
            withLinks(new LinkRequest(2L, LinkDirection.BEFORE, false, null)), ADMIN))
            .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsTheSameTaskLinkedTwice() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        assertThatThrownBy(() -> service.create(
            withLinks(
                new LinkRequest(2L, LinkDirection.BEFORE, true, null),
                new LinkRequest(2L, LinkDirection.AFTER, true, null)),
            ADMIN))
            .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsALinkToItself() {
        when(tasks.findById(1L)).thenReturn(Optional.of(task(Task.Status.CREATED)));

        TaskRequest selfLink = withLinks(new LinkRequest(1L, LinkDirection.BEFORE, true, null));

        assertThatThrownBy(() -> service.update(1L, selfLink, ADMIN)).isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void refusesAnUnknownProject() {
        doThrow(new ProjectNotFoundException(99L)).when(projects).checkActive(99L);

        assertThatThrownBy(() -> service.create(
            new TaskRequest("Task", "Text", false, "Maintenance", null, null, false, null, null, null, 99L,
                null),
            ADMIN))
            .isInstanceOf(ProjectNotFoundException.class);
        verify(tasks, never()).save(any(Task.class));
    }

    // Access rules (CDCF 2.4)

    @Test
    void aCollaboratorCannotCreateAnExperimentalTask() {
        when(projects.roleOf(PROJECT_ID, RESEARCHER)).thenReturn(Optional.of(ProjectRole.COLLABORATOR));

        assertThatThrownBy(() -> service.create(experimentalRequest(), RESEARCHER))
            .isInstanceOf(ForbiddenException.class);
        verify(tasks, never()).save(any(Task.class));
    }

    @Test
    void theOwnerCannotValidateAnExperimentalTask() {
        when(tasks.findById(1L)).thenReturn(Optional.of(experimentalTask(Task.Status.CREATED, PROJECT_ID)));
        when(projects.roleOf(PROJECT_ID, RESEARCHER)).thenReturn(Optional.of(ProjectRole.OWNER));

        assertThatThrownBy(() -> service.changeStatus(1L, Task.Status.VALIDATED, RESEARCHER))
            .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void anAssignedTechnicianStartsAValidatedTask() {
        when(tasks.findById(1L)).thenReturn(Optional.of(experimentalTask(Task.Status.VALIDATED, PROJECT_ID)));
        when(tasks.findAssigneeIds(1L)).thenReturn(List.of(TECHNICIAN.id()));

        TaskResponse started = service.changeStatus(1L, Task.Status.IN_PROGRESS, TECHNICIAN);

        assertThat(started.status()).isEqualTo(Task.Status.IN_PROGRESS);
    }

    @Test
    void aTechnicianCannotStartATaskNotValidatedYet() {
        when(tasks.findById(1L)).thenReturn(Optional.of(experimentalTask(Task.Status.CREATED, PROJECT_ID)));
        when(tasks.findAssigneeIds(1L)).thenReturn(List.of(TECHNICIAN.id()));

        assertThatThrownBy(() -> service.changeStatus(1L, Task.Status.IN_PROGRESS, TECHNICIAN))
            .isInstanceOf(TaskStateException.class);
    }

    @Test
    void aManagementTaskIsHiddenFromNonMembers() {
        Task management = task(Task.Status.CREATED);
        management.setProjectId(PROJECT_ID);
        when(tasks.findById(1L)).thenReturn(Optional.of(management));
        when(projects.roleOf(anyLong(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(1L, RESEARCHER)).isInstanceOf(TaskNotFoundException.class);
    }

    @Test
    void anAssignmentNeedsTheMinimumStaff() {
        Task experimental = experimentalTask(Task.Status.VALIDATED, null);
        experimental.setMinStaff(2);
        when(tasks.findById(1L)).thenReturn(Optional.of(experimental));

        assertThatThrownBy(() -> service.assign(1L, List.of(TECHNICIAN.id()), TECH_MANAGER))
            .isInstanceOf(InvalidTaskException.class);
        verify(tasks, never()).clearAssignees(anyLong());
    }

    private static TaskRequest request(String name) {
        return new TaskRequest(name, "Description", false, "Maintenance", null, null, false, null, null, null, null, null);
    }

    private static TaskRequest experimentalRequest() {
        return new TaskRequest(
            "Essai", "Description", true, "Essai", 1.0, null, false, null, null, 2, PROJECT_ID, null);
    }

    private static TaskRequest withDates(LocalDate start, boolean flexible, LocalDate end) {
        return new TaskRequest(
            "Task", "Description", false, "Maintenance", null, start, flexible, end, null, null, null, null);
    }

    private static TaskRequest withLinks(LinkRequest... links) {
        return new TaskRequest(
            "Task", "Description", false, "Maintenance", null, null, false, null, null, null, null, List.of(links));
    }

    private static Task task(Task.Status status) {
        Task task = new Task();
        task.setName("Task");
        task.setStatus(status);
        return task;
    }

    private static Task experimentalTask(Task.Status status, Long projectId) {
        Task task = task(status);
        task.setExperimental(true);
        task.setProjectId(projectId);
        return task;
    }
}
