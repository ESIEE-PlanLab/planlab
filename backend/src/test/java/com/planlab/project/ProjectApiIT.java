package com.planlab.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.planlab.AbstractIntegrationTest;
import java.time.LocalDate;

import com.planlab.AdminByDefault;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests of the projects REST API, and of the link between tasks and projects.
 *
 * The requests go through the whole Spring stack (routing, JSON, validation,
 * error handling) down to the real PostgreSQL of AbstractIntegrationTest.
 */
@AutoConfigureMockMvc
@Import(AdminByDefault.class)
@Sql("/test-users.sql")
class ProjectApiIT extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ProjectRepository projects;

    // TaskRepository is in another package: the tasks are handled with plain SQL
    @Autowired
    private JdbcTemplate jdbc;

    // The database is shared by the tests: each one starts from empty tables.
    // The tasks first, because task.project_id references project.
    @BeforeEach
    void emptyTheTables() {
        jdbc.update("DELETE FROM task");
        projects.deleteAll();
    }

    @Test
    void createsAnActiveProject() throws Exception {
        mvc.perform(post("/api/projects").contentType(APPLICATION_JSON).content("""
                        {"name": "Fibre concrete", "startedDate": "2026-01-05", "estimatedDurationDays": 120}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Fibre concrete"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.startedDate").value("2026-01-05"))
                .andExpect(jsonPath("$.estimatedDurationDays").value(120.0));

        assertThat(projects.count()).isEqualTo(1);
    }

    @Test
    void rejectsInvalidProjects() throws Exception {
        // No name
        mvc.perform(post("/api/projects").contentType(APPLICATION_JSON).content("""
                        {"name": "", "startedDate": "2026-01-05"}
                        """))
                .andExpect(status().isBadRequest());
        // No start date
        mvc.perform(post("/api/projects").contentType(APPLICATION_JSON).content("""
                        {"name": "Project"}
                        """))
                .andExpect(status().isBadRequest());
        // Negative duration
        mvc.perform(post("/api/projects").contentType(APPLICATION_JSON).content("""
                        {"name": "Project", "startedDate": "2026-01-05", "estimatedDurationDays": -1}
                        """))
                .andExpect(status().isBadRequest());
        // Unknown status
        mvc.perform(post("/api/projects").contentType(APPLICATION_JSON).content("""
                        {"name": "Project", "startedDate": "2026-01-05", "status": "CREATED"}
                        """))
                .andExpect(status().isBadRequest());

        assertThat(projects.count()).isZero();
    }

    @Test
    void listsTheProjects() throws Exception {
        saveProject("First", Project.Status.ACTIVE);
        saveProject("Second", Project.Status.PAUSED);

        mvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("First"))
                .andExpect(jsonPath("$[1].name").value("Second"));
    }

    @Test
    void changesAnActiveProject() throws Exception {
        Project project = saveProject("Old name", Project.Status.ACTIVE);

        mvc.perform(put("/api/projects/{id}", project.getId())
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name": "New name", "startedDate": "2026-02-01"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New name"));

        assertThat(projects.findById(project.getId()).orElseThrow().getName()).isEqualTo("New name");
    }

    @Test
    void refusesToChangeAProjectThatIsNotActive() throws Exception {
        Project project = saveProject("Closed", Project.Status.CLOSED);

        mvc.perform(put("/api/projects/{id}", project.getId())
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name": "New name", "startedDate": "2026-02-01"}
                                """))
                .andExpect(status().isConflict());

        assertThat(projects.findById(project.getId()).orElseThrow().getName()).isEqualTo("Closed");
    }

    @Test
    void deletesAProjectWithoutTasks() throws Exception {
        Project project = saveProject("To delete", Project.Status.ACTIVE);

        mvc.perform(delete("/api/projects/{id}", project.getId())).andExpect(status().isNoContent());

        assertThat(projects.existsById(project.getId())).isFalse();
    }

    @Test
    void refusesToDeleteAProjectWithTasks() throws Exception {
        Project project = saveProject("With tasks", Project.Status.ACTIVE);
        jdbc.update("INSERT INTO task (name, project_id) VALUES ('Task', ?)", project.getId());

        mvc.perform(delete("/api/projects/{id}", project.getId())).andExpect(status().isConflict());

        assertThat(projects.existsById(project.getId())).isTrue();
    }

    @Test
    void answers404ForAnUnknownProject() throws Exception {
        mvc.perform(get("/api/projects/{id}", 999_999)).andExpect(status().isNotFound());
        mvc.perform(put("/api/projects/{id}", 999_999)
                        .contentType(APPLICATION_JSON)
                        .content("""
                        {"name": "Project", "startedDate": "2026-01-05"}
                        """))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/projects/{id}", 999_999)).andExpect(status().isNotFound());
    }

    @Test
    void createsATaskInAProject() throws Exception {
        Project project = saveProject("Project", Project.Status.ACTIVE);

        mvc.perform(post("/api/tasks")
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\": \"Task\", \"description\": \"Text\", \"activityType\": \"Maintenance\", \"projectId\": " + project.getId() + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projectId").value(project.getId()));
    }

    @Test
    void refusesATaskInAnUnknownProject() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Maintenance", "projectId": 999999}
                        """))
                .andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM task", Integer.class))
                .isZero();
    }

    private Project saveProject(String name, Project.Status status) {
        Project project = new Project();
        project.setName(name);
        project.setStartedDate(LocalDate.of(2026, 1, 5));
        project.setStatus(status);
        return projects.save(project);
    }
}
