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
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests of the business rules of TaskService.
 * No Spring and no database: the repository is replaced by a Mockito mock.
 */
class TaskServiceTest {

    private TaskRepository tasks;
    private ProjectService projects;
    private TaskService service;

    @BeforeEach
    void setUp() {
        tasks = mock(TaskRepository.class);
        projects = mock(ProjectService.class);
        service = new TaskService(tasks, projects);
    }

    @Test
    void appliesTheDefaultValuesOnCreation() {
        when(tasks.save(any(Task.class))).thenAnswer(call -> call.getArgument(0));

        TaskResponse created = service.create(new TaskRequest("Task", null, false, null, null, null, null, null));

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
        assertThatThrownBy(() ->
                        service.update(1L, new TaskRequest("New name", null, false, null, null, null, null, null)))
                .isInstanceOf(TaskArchivedException.class);
    }

    @Test
    void reportsAnUnknownTask() {
        when(tasks.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(42L)).isInstanceOf(TaskNotFoundException.class);
        assertThatThrownBy(() -> service.delete(42L)).isInstanceOf(TaskNotFoundException.class);
        verify(tasks, never()).delete(any(Task.class));
    }

    @Test
    void refusesAnUnknownProject() {
        doThrow(new ProjectNotFoundException(99L)).when(projects).checkExists(99L);

        assertThatThrownBy(() -> service.create(new TaskRequest("Task", null, false, null, null, null, null, 99L)))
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
