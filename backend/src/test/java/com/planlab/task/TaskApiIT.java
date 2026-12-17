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
import com.planlab.AdminByDefault;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests of the tasks REST API.
 *
 * The requests go through the whole Spring stack (routing, JSON, validation,
 * error handling) down to the real PostgreSQL of AbstractIntegrationTest.
 * MockMvc calls the application directly, without opening a network port.
 */
@AutoConfigureMockMvc
@Import(AdminByDefault.class)
@Sql("/test-users.sql")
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
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                                {"name": "Prepare the samples", "description": "12 cylinders", "activityType": "Fabrication",
                                 "estimatedDurationDays": 1.5}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Prepare the samples"))
                .andExpect(jsonPath("$.activityType").value("Fabrication"))
                .andExpect(jsonPath("$.dateFlexible").value(false))
                .andExpect(jsonPath("$.links.length()").value(0))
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
    void rejectsATaskWithoutDescriptionOrActivityType() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "activityType": "Fabrication"}
                        """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text"}
                        """))
                .andExpect(status().isBadRequest());

        assertThat(tasks.count()).isZero();
    }

    @Test
    void rejectsInvalidValues() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication",
                         "estimatedDurationDays": -0.5, "minStaff": 0}
                        """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication", "status": "UNKNOWN"}
                        """))
                .andExpect(status().isBadRequest());

        assertThat(tasks.count()).isZero();
    }

    @Test
    void storesEveryStatusOfTheCdct() throws Exception {
        for (Task.Status status : Task.Status.values()) {
            mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                            {"name": "Task", "description": "Text", "activityType": "Fabrication", "status": "%s"}
                            """.formatted(status)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status").value(status.name()));
        }
    }

    @Test
    void storesAFlexibleDateWindow() throws Exception {
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication",
                         "scheduledDate": "2027-03-12", "dateFlexible": true, "latestDate": "2027-03-19"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.dateFlexible").value(true))
                .andExpect(jsonPath("$.latestDate").value("2027-03-19"));

        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication",
                         "scheduledDate": "2027-03-12", "dateFlexible": true, "latestDate": "2027-03-01"}
                        """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createsATaskWithLinksSeenFromBothSides() throws Exception {
        Task mould = saveTask("Prepare the moulds");

        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Test assembly", "description": "Text", "activityType": "Fabrication",
                         "links": [{"taskId": %d, "direction": "BEFORE", "flexible": false, "gapDays": 4}]}
                        """.formatted(mould.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.links.length()").value(1))
                .andExpect(jsonPath("$.links[0].taskId").value(mould.getId()))
                .andExpect(jsonPath("$.links[0].direction").value("BEFORE"))
                .andExpect(jsonPath("$.links[0].flexible").value(false))
                .andExpect(jsonPath("$.links[0].gapDays").value(4));

        // Seen from the first task, the new task comes after it
        mvc.perform(get("/api/tasks/{id}", mould.getId()))
                .andExpect(jsonPath("$.links[0].direction").value("AFTER"))
                .andExpect(jsonPath("$.links[0].gapDays").value(4));
    }

    @Test
    void rejectsInvalidLinks() throws Exception {
        Task mould = saveTask("Prepare the moulds");

        // Fixed link without gap
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication",
                         "links": [{"taskId": %d, "direction": "BEFORE", "flexible": false}]}
                        """.formatted(mould.getId())))
                .andExpect(status().isBadRequest());

        // Unknown task
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Task", "description": "Text", "activityType": "Fabrication",
                         "links": [{"taskId": 999999, "direction": "AFTER", "flexible": true}]}
                        """))
                .andExpect(status().isBadRequest());

        // Nothing is kept when a link is refused
        assertThat(tasks.count()).isEqualTo(1);
    }

    @Test
    void deletingATaskDeletesItsLinks() throws Exception {
        Task mould = saveTask("Prepare the moulds");
        mvc.perform(post("/api/tasks").contentType(APPLICATION_JSON).content("""
                        {"name": "Test assembly", "description": "Text", "activityType": "Fabrication",
                         "links": [{"taskId": %d, "direction": "BEFORE", "flexible": true}]}
                        """.formatted(mould.getId())))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/tasks/{id}", mould.getId())).andExpect(status().isNoContent());

        mvc.perform(get("/api/tasks"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].links.length()").value(0));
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
        task.setDescription("Description");
        task.setActivityType("Maintenance");
        return tasks.save(task);
    }
}
