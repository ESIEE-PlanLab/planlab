package com.planlab;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Checks that the test data of db/seed loads with the dev profile.
 *
 * Uses its own PostgreSQL: the dev data must not end up in the database of
 * the other integration tests, which run without the dev profile.
 */
@SpringBootTest
@ActiveProfiles("dev")
@Testcontainers
class DevSeedIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:19-alpine");

    @Autowired
    private Flyway flyway;

    @Test
    void seedScriptsAreApplied() {
        // A repeatable migration (R__) has no version
        assertThat(flyway.info().applied())
                .as("repeatable migrations of db/seed")
                .anyMatch(migration -> migration.getVersion() == null);
        assertThat(flyway.info().applied())
                .as("failed migrations")
                .noneMatch(migration -> migration.getState().isFailed());
    }
}
