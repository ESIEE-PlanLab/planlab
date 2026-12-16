package com.planlab.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.planlab.project.ProjectNotFoundException;
import com.planlab.project.ProjectService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests of the business rules of TaskService.
 * No Spring and no database: the repositories are replaced by Mockito mocks.
 */
class TaskServiceTest {

    private TaskRepository tasks;
    private TaskLinkRepository links;
    private ProjectService projects;
    private TaskService service;

    @BeforeEach
    void setUp() {
        tasks = mock(TaskRepository.class);
        links = mock(TaskLinkRepository.class);
        projects = mock(ProjectService.class);
        service = new TaskService(tasks, links, projects);
    }

    @Test
    void appliesTheDefaultValuesOnCreation() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        TaskResponse created = service.create(request("Task"));

        assertThat(created.status()).isEqualTo(Task.Status.CREATED);
        assertThat(created.minStaff()).isEqualTo(1);
    }

    @Test
    void changesTheStatusOfATask() {
        Task task = task(Task.Status.CREATED);
        when(tasks.findById(1L)).thenReturn(Optional.of(task));

        TaskResponse changed = service.changeStatus(1L, Task.Status.VALIDATED);

        assertThat(changed.status()).isEqualTo(Task.Status.VALIDATED);
    }

    @Test
    void refusesToChangeAnArchivedTask() {
        when(tasks.findById(1L)).thenReturn(Optional.of(task(Task.Status.ARCHIVED)));

        assertThatThrownBy(() -> service.changeStatus(1L, Task.Status.CREATED))
                .isInstanceOf(TaskArchivedException.class);
        assertThatThrownBy(() -> service.update(1L, request("New name"))).isInstanceOf(TaskArchivedException.class);
    }

    @Test
    void reportsAnUnknownTask() {
        when(tasks.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(42L)).isInstanceOf(TaskNotFoundException.class);
        assertThatThrownBy(() -> service.delete(42L)).isInstanceOf(TaskNotFoundException.class);
        verify(tasks, never()).delete(any(Task.class));
    }

    @Test
    void rejectsAFlexibleDateWithoutEndDate() {
        TaskRequest flexible = withDates(LocalDate.now(), true, null);

        assertThatThrownBy(() -> service.create(flexible)).isInstanceOf(InvalidTaskException.class);
        verify(tasks, never()).save(any(Task.class));
    }

    @Test
    void rejectsAnEndDateBeforeTheStartDate() {
        LocalDate start = LocalDate.of(2027, 3, 12);
        TaskRequest backwards = withDates(start, true, start.minusDays(1));

        assertThatThrownBy(() -> service.create(backwards)).isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsAnEndDateOnAFixedDate() {
        TaskRequest fixed = withDates(LocalDate.now(), false, LocalDate.now());

        assertThatThrownBy(() -> service.create(fixed)).isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsALinkToAnUnknownTask() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));
        when(tasks.findAllById(any())).thenReturn(List.of());

        assertThatThrownBy(() -> service.create(withLinks(new LinkRequest(99L, LinkDirection.BEFORE, true, null))))
                .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsAFixedLinkWithoutGap() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        assertThatThrownBy(() -> service.create(withLinks(new LinkRequest(2L, LinkDirection.BEFORE, false, null))))
                .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsTheSameTaskLinkedTwice() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        assertThatThrownBy(() -> service.create(withLinks(
                        new LinkRequest(2L, LinkDirection.BEFORE, true, null),
                        new LinkRequest(2L, LinkDirection.AFTER, true, null))))
                .isInstanceOf(InvalidTaskException.class);
    }

    @Test
    void rejectsALinkToItself() {
        Task task = task(Task.Status.CREATED);
        when(tasks.findById(1L)).thenReturn(Optional.of(task));

        TaskRequest selfLink = withLinks(new LinkRequest(1L, LinkDirection.BEFORE, true, null));

        assertThatThrownBy(() -> service.update(1L, selfLink)).isInstanceOf(InvalidTaskException.class);
    }

    private static TaskRequest request(String name) {
        return new TaskRequest(name, "Description", false, "Maintenance", null, null, false, null, null, null, null, null);
    }

    private static TaskRequest withDates(LocalDate start, boolean flexible, LocalDate end) {
        return new TaskRequest(
                "Task", "Description", false, "Maintenance", null, start, flexible, end, null, null, null, null);
    }

    private static TaskRequest withLinks(LinkRequest... links) {
        return new TaskRequest(
                "Task", "Description", false, "Maintenance", null, null, false, null, null, null, null, List.of(links));
    }

    @Test
    void refusesAnUnknownProject() {
        doThrow(new ProjectNotFoundException(99L)).when(projects).checkExists(99L);

        assertThatThrownBy(() -> service.create(new TaskRequest("Task", "Text", false, "Maintenance", null, null, false, null, null, null, 99L, null)))
                .isInstanceOf(ProjectNotFoundException.class);
        verify(tasks, never()).save(any(Task.class));
    }

    private static Task task(Task.Status status) {
        Task task = new Task();
        task.setName("Task");
        task.setStatus(status);
        return task;
    }
}
