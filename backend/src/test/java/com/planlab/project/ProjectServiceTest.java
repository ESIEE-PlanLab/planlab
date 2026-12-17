package com.planlab.project;

import static com.planlab.TestUsers.ADMIN;
import static com.planlab.TestUsers.RESEARCHER;
import static com.planlab.TestUsers.TECHNICIAN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.planlab.user.ForbiddenException;
import com.planlab.user.UserService;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Unit tests of the business rules of ProjectService.
 * No Spring and no database: the repository and UserService are replaced by Mockito mocks.
 * The project of the tests has the id 1; RESEARCHER is its owner, manager or collaborator depending on the test.
 */
class ProjectServiceTest {

    private static final long ID = 1L;

    private ProjectRepository projects;
    private UserService users;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        projects = mock(ProjectRepository.class);
        users = mock(UserService.class);
        service = new ProjectService(projects, users);
    }

    // Rules of the projects

    @Test
    void createsAnActiveProjectWhoseCreatorIsTheOwner() {
        when(projects.save(any(Project.class))).thenAnswer(call -> call.getArgument(0));

        ProjectResponse created = service.create(request("Béton bas carbone"), RESEARCHER);

        assertThat(created.status()).isEqualTo(Project.Status.ACTIVE);
        assertThat(created.name()).isEqualTo("Béton bas carbone");
        // The id is given by the database, which is not there in a unit test
        verify(projects).addMember(isNull(), eq(RESEARCHER.id()), eq("OWNER"));
    }

    @Test
    void refusesANameAlreadyUsed() {
        when(projects.existsByNameIgnoreCase("Béton bas carbone")).thenReturn(true);

        assertThatThrownBy(() -> service.create(request("Béton bas carbone"), RESEARCHER))
            .isInstanceOf(ProjectConflictException.class);
        verify(projects, never()).save(any(Project.class));
    }

    @Test
    void updatesAnActiveProject() {
        Project project = project(Project.Status.ACTIVE);
        when(projects.findById(ID)).thenReturn(Optional.of(project));
        member("MANAGER");

        ProjectResponse updated = service.update(ID, request("Nouveau nom"), RESEARCHER);

        assertThat(updated.name()).isEqualTo("Nouveau nom");
    }

    @Test
    void refusesToChangeAProjectThatIsNotActive() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.PAUSED)));

        assertThatThrownBy(() -> service.update(ID, request("Nouveau nom"), ADMIN))
            .isInstanceOf(ProjectNotActiveException.class);
    }

    @Test
    void deletesAProjectWithoutTasks() {
        Project project = project(Project.Status.ACTIVE);
        when(projects.findById(ID)).thenReturn(Optional.of(project));
        when(projects.hasTasks(ID)).thenReturn(false);

        service.delete(ID, ADMIN);

        verify(projects).delete(project);
    }

    @Test
    void refusesToDeleteAProjectWithTasks() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        when(projects.hasTasks(ID)).thenReturn(true);

        assertThatThrownBy(() -> service.delete(ID, ADMIN)).isInstanceOf(ProjectHasTasksException.class);
        verify(projects, never()).delete(any(Project.class));
    }

    @Test
    void reportsAnUnknownProject() {
        when(projects.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(42L, ADMIN)).isInstanceOf(ProjectNotFoundException.class);
        assertThatThrownBy(() -> service.delete(42L, ADMIN)).isInstanceOf(ProjectNotFoundException.class);
    }

    @Test
    void pausesResumesAndClosesAProject() {
        Project project = project(Project.Status.ACTIVE);
        when(projects.findById(ID)).thenReturn(Optional.of(project));
        member("OWNER");

        service.changeStatus(ID, Project.Status.PAUSED, RESEARCHER);
        assertThat(project.getStatus()).isEqualTo(Project.Status.PAUSED);
        service.changeStatus(ID, Project.Status.ACTIVE, RESEARCHER);
        service.changeStatus(ID, Project.Status.CLOSED, RESEARCHER);

        // Same status, or a closed project that would come back: 409
        assertThatThrownBy(() -> service.changeStatus(ID, Project.Status.CLOSED, RESEARCHER))
            .isInstanceOf(ProjectConflictException.class);
        assertThatThrownBy(() -> service.changeStatus(ID, Project.Status.ACTIVE, RESEARCHER))
            .isInstanceOf(ProjectConflictException.class);
    }

    // Access rules (CDCF 2.4)

    @Test
    void hidesAProjectFromNonMembers() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        when(projects.findRole(ID, RESEARCHER.id())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(ID, RESEARCHER)).isInstanceOf(ProjectNotFoundException.class);
    }

    @Test
    void aCollaboratorCannotChangeTheProject() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        member("COLLABORATOR");

        assertThatThrownBy(() -> service.update(ID, request("Nouveau nom"), RESEARCHER))
            .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.changeStatus(ID, Project.Status.PAUSED, RESEARCHER))
            .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void onlyAnAdministratorDeletesAProject() {
        member("OWNER");

        assertThatThrownBy(() -> service.delete(ID, RESEARCHER)).isInstanceOf(ForbiddenException.class);
        verify(projects, never()).delete(any(Project.class));
    }

    @Test
    void theOwnerAddsACollaborator() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        member("OWNER");
        when(users.findActive(TECHNICIAN.id())).thenReturn(Optional.of(TECHNICIAN));
        when(projects.findRole(ID, TECHNICIAN.id())).thenReturn(Optional.empty());

        MemberResponse added = service.addMember(ID, new MemberRequest(TECHNICIAN.id(), null), RESEARCHER);

        assertThat(added.role()).isEqualTo(ProjectRole.COLLABORATOR);
        verify(projects).addMember(ID, TECHNICIAN.id(), "COLLABORATOR");
    }

    @Test
    void refusesADisabledAccountOrSomeoneAlreadyInTheProject() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        member("OWNER");
        when(users.findActive(TECHNICIAN.id())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.addMember(ID, new MemberRequest(TECHNICIAN.id(), null), RESEARCHER))
            .isInstanceOf(com.planlab.user.UserConflictException.class);

        when(users.findActive(TECHNICIAN.id())).thenReturn(Optional.of(TECHNICIAN));
        when(projects.findRole(ID, TECHNICIAN.id())).thenReturn(Optional.of("VISITOR"));

        assertThatThrownBy(() -> service.addMember(ID, new MemberRequest(TECHNICIAN.id(), null), RESEARCHER))
            .isInstanceOf(ProjectConflictException.class);
        verify(projects, never()).addMember(anyLong(), anyLong(), anyString());
    }

    @Test
    void theOwnerCannotBeRemoved() {
        when(projects.findById(ID)).thenReturn(Optional.of(project(Project.Status.ACTIVE)));
        member("OWNER");

        assertThatThrownBy(() -> service.removeMember(ID, RESEARCHER.id(), ADMIN))
            .isInstanceOf(ProjectConflictException.class);
        verify(projects, never()).removeMember(anyLong(), anyLong());
    }

    /** RESEARCHER has this role in the project of the tests. */
    private void member(String role) {
        when(projects.findRole(ID, RESEARCHER.id())).thenReturn(Optional.of(role));
    }

    private static ProjectRequest request(String name) {
        return new ProjectRequest(name, "Description", null, LocalDate.of(2027, 1, 4), 90.0);
    }

    private static Project project(Project.Status status) {
        Project project = new Project();
        project.setName("Projet");
        project.setStatus(status);
        project.setStartedDate(LocalDate.of(2027, 1, 4));
        return project;
    }
}
