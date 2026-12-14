package com.planlab;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * Checks the database on an empty PostgreSQL, as at a first installation.
 *
 * If the application context starts, Flyway applied every migration of
 * db/migration and Hibernate validated the entities against the tables
 * (ddl-auto: validate). A SQL error or an entity that does not match its
 * table makes this test fail.
 */
class DatabaseIT extends AbstractIntegrationTest {

    @Autowired
    private Flyway flyway;

    @Test
    void allMigrationsAreApplied() {
        assertThat(flyway.info().current()).as("current schema version").isNotNull();
        assertThat(flyway.info().pending()).as("pending migrations").isEmpty();
        assertThat(flyway.info().applied())
                .as("failed migrations")
                .noneMatch(migration -> migration.getState().isFailed());
    }
}
