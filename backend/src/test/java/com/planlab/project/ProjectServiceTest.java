package com.planlab.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests of the business rules of ProjectService.
 * No Spring and no database: the repository is replaced by a Mockito mock.
 */
class ProjectServiceTest {

    private static final LocalDate START = LocalDate.of(2026, 1, 5);

    private ProjectRepository projects;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        projects = mock(ProjectRepository.class);
        service = new ProjectService(projects);
    }

    @Test
    void createsAnActiveProjectByDefault() {
        when(projects.save(any(Project.class))).thenAnswer(call -> call.getArgument(0));

        ProjectResponse created = service.create(new ProjectRequest("Project", null, null, START, null));

        assertThat(created.status()).isEqualTo(Project.Status.ACTIVE);
        assertThat(created.startedDate()).isEqualTo(START);
    }

    @Test
    void changesAnActiveProject() {
        when(projects.findById(1L)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));

        ProjectResponse changed = service.update(1L, new ProjectRequest("New name", null, null, START, 30.0));

        assertThat(changed.name()).isEqualTo("New name");
        assertThat(changed.estimatedDurationDays()).isEqualTo(30.0);
    }

    @Test
    void refusesToChangeAProjectThatIsNotActive() {
        Project paused = project(Project.Status.PAUSED);
        when(projects.findById(1L)).thenReturn(Optional.of(paused));

        assertThatThrownBy(() -> service.update(1L, new ProjectRequest("New name", null, null, START, null)))
                .isInstanceOf(ProjectNotActiveException.class);
        assertThat(paused.getName()).isEqualTo("Project");
    }

    @Test
    void deletesAProjectWithoutTasks() {
        Project project = project(Project.Status.ACTIVE);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(projects.hasTasks(1L)).thenReturn(false);

        service.delete(1L);

        verify(projects).delete(project);
    }

    @Test
    void refusesToDeleteAProjectWithTasks() {
        when(projects.findById(1L)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        when(projects.hasTasks(1L)).thenReturn(true);

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(ProjectHasTasksException.class);
        verify(projects, never()).delete(any(Project.class));
    }

    @Test
    void reportsAnUnknownProject() {
        when(projects.findById(42L)).thenReturn(Optional.empty());
        when(projects.existsById(42L)).thenReturn(false);

        assertThatThrownBy(() -> service.get(42L)).isInstanceOf(ProjectNotFoundException.class);
        assertThatThrownBy(() -> service.delete(42L)).isInstanceOf(ProjectNotFoundException.class);
        assertThatThrownBy(() -> service.checkExists(42L)).isInstanceOf(ProjectNotFoundException.class);
        verify(projects, never()).delete(any(Project.class));
    }

    private static Project project(Project.Status status) {
        Project project = new Project();
        project.setName("Project");
        project.setStartedDate(START);
        project.setStatus(status);
        return project;
    }
}
