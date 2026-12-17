package com.planlab.user;

import static com.planlab.TestUsers.ADMIN;
import static com.planlab.TestUsers.HEADER;
import static com.planlab.TestUsers.PASSWORD;
import static com.planlab.TestUsers.RESEARCHER;
import static com.planlab.TestUsers.TECHNICIAN;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planlab.AbstractIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;

/** Demo authentication, accounts and project roles (CDCF IU_1 to IU_7, PJ_1, PJ_3, PJ_7, PL_1). */
@AutoConfigureMockMvc
@Sql("/test-users.sql")
class AuthApiIT extends AbstractIntegrationTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper json;

    private static String login(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    @Test
    void loginReturnsTheUser() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(login("TEST.technician@planlab.fr", PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(TECHNICIAN.id()))
                .andExpect(jsonPath("$.technical").value(true))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void wrongPasswordGives401AndDisabledAccountGives403() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(login("test.technician@planlab.fr", "Wrong#2027")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(login("test.inactive@planlab.fr", PASSWORD)))
                .andExpect(status().isForbidden());
    }

    @Test
    void requestWithoutKnownUserGives401() throws Exception {
        mockMvc.perform(get("/api/tasks")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").header(HEADER, "999999")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").header(HEADER, ADMIN.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(ADMIN.email()));
    }

    @Test
    void onlyAnAdministratorCreatesAccounts() throws Exception {
        String email = "new." + UUID.randomUUID() + "@planlab.fr";
        String body = "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\","
                + "\"firstName\":\"New\",\"lastName\":\"User\",\"technical\":true}";
        mockMvc.perform(post("/api/users").header(HEADER, RESEARCHER.id())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/users").header(HEADER, ADMIN.id())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.active").value(true));
        mockMvc.perform(post("/api/users").header(HEADER, ADMIN.id())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void aWeakPasswordIsRefused() throws Exception {
        mockMvc.perform(put("/api/users/me/password").header(HEADER, RESEARCHER.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + PASSWORD
                                + "\",\"newPassword\":\"short\",\"confirmation\":\"short\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void everyUserCreatesAProjectAndBecomesItsOwner() throws Exception {
        long projectId = createProject(TECHNICIAN);
        mockMvc.perform(get("/api/projects/mine").header(HEADER, TECHNICIAN.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.project.id == " + projectId + ")].role").value("OWNER"));
    }

    @Test
    void aProjectIsHiddenFromNonMembersAndOnlyAnAdministratorDeletesIt() throws Exception {
        long projectId = createProject(RESEARCHER);
        mockMvc.perform(get("/api/projects/" + projectId).header(HEADER, TECHNICIAN.id()))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/" + projectId).header(HEADER, RESEARCHER.id()))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/projects/" + projectId).header(HEADER, ADMIN.id()))
                .andExpect(status().isNoContent());
    }

    @Test
    void theOwnerAddsACollaboratorWhoThenSeesTheProject() throws Exception {
        long projectId = createProject(RESEARCHER);
        mockMvc.perform(post("/api/projects/" + projectId + "/members").header(HEADER, RESEARCHER.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":" + TECHNICIAN.id() + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("COLLABORATOR"));
        mockMvc.perform(get("/api/projects/" + projectId).header(HEADER, TECHNICIAN.id()))
                .andExpect(status().isOk());
        // A collaborator cannot manage the members
        mockMvc.perform(delete("/api/projects/" + projectId + "/members/" + RESEARCHER.id())
                        .header(HEADER, TECHNICIAN.id()))
                .andExpect(status().isForbidden());
    }

    private long createProject(CurrentUser owner) throws Exception {
        String body = "{\"name\":\"Test " + UUID.randomUUID() + "\",\"startedDate\":\"2027-01-01\"}";
        String response = mockMvc.perform(post("/api/projects").header(HEADER, owner.id())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(response);
        return node.get("id").asLong();
    }
}
