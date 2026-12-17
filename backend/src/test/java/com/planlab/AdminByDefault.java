package com.planlab;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcBuilderCustomizer;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/**
 * Sends every MockMvc request as the test administrator, unless the request sets its own X-User-Id header.
 * Add @Import(AdminByDefault.class) and @Sql("/test-users.sql") to an integration test written before the users.
 */
@TestConfiguration
public class AdminByDefault {

    @Bean
    MockMvcBuilderCustomizer adminByDefault() {
        return builder -> builder.defaultRequest(get("/").header(TestUsers.HEADER, TestUsers.ADMIN.id()));
    }
}
