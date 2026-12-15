package com.planlab.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.planlab.AbstractIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests of the tasks REST API.
 *
 * The requests go through the whole Spring stack (routing, JSON, validation,
 * error handling) down to the real PostgreSQL of AbstractIntegrationTest.
 * MockMvc calls the application directly, without opening a network port.
 */
@AutoConfigureMockMvc
class TaskApiIT extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private TaskRepository tasks;

    // The database is shared by the tests: each one starts from an empty table
    @BeforeEach
    void emptyTheTable() {
        tasks.deleteAll();
    }

    @Test
    void createsATaskWithTheDefaultValues() throws Exception {
        mvc.perform(post("/api/tasks")
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name": "Prepare the samples", "estimatedDurationDays": 1.5}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Prepare the samples"))
                .andExpect(jsonPath("$.estimatedDurationDays").value(1.5))
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andExpect(jsonPath("$.minStaff").value(1))
                .andExpect(jsonPath("$.experimental").value(false));

        // The task is really written in the database
        assertThat(tasks.count()).isEqualTo(1);
    }

    @Test
    void rejectsATaskWithoutName() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": ""}
                        """))
                .andExpect(status().isBadRequest());

        assertThat(tasks.count()).isZero();
    }

    @Test
    void rejectsInvalidValues() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "estimatedDurationDays": -0.5, "minStaff": 0}
                        """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "status": "UNKNOWN"}
                        """))
                .andExpect(status().isBadRequest());

        assertThat(tasks.count()).isZero();
    }

    @Test
    void listsTheTasks() throws Exception {
        saveTask("First");
        saveTask("Second");

        mvc.perform(get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("First"))
                .andExpect(jsonPath("$[1].name").value("Second"));
    }

    @Test
    void changesTheStatus() throws Exception {
        Task task = saveTask("Analyse the results");

        mvc.perform(patch("/api/tasks/{id}/status", task.getId())
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"status": "VALIDATED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VALIDATED"));

        assertThat(tasks.findById(task.getId()).orElseThrow().getStatus()).isEqualTo(Task.Status.VALIDATED);
    }

    @Test
    void refusesToChangeAnArchivedTask() throws Exception {
        Task task = saveTask("Archived");
        task.setStatus(Task.Status.ARCHIVED);
        tasks.save(task);

        mvc.perform(patch("/api/tasks/{id}/status", task.getId())
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"status": "CREATED"}
                                """))
                .andExpect(status().isConflict());

        assertThat(tasks.findById(task.getId()).orElseThrow().getStatus()).isEqualTo(Task.Status.ARCHIVED);
    }

    @Test
    void deletesATask() throws Exception {
        Task task = saveTask("To delete");

        mvc.perform(delete("/api/tasks/{id}", task.getId())).andExpect(status().isNoContent());

        assertThat(tasks.existsById(task.getId())).isFalse();
    }

    @Test
    void answers404ForAnUnknownTask() throws Exception {
        mvc.perform(get("/api/tasks/{id}", 999_999)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/tasks/{id}", 999_999)).andExpect(status().isNotFound());
    }

    private Task saveTask(String name) {
        Task task = new Task();
        task.setName(name);
        return tasks.save(task);
    }
}
