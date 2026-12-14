package com.planlab;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base class of the integration tests.
 *
 * Starts one real PostgreSQL in a container, shared by every test class that
 * extends this one. @ServiceConnection points the Spring datasource (and so
 * Flyway and Hibernate) at this container instead of the configured database.
 */
@SpringBootTest
public abstract class AbstractIntegrationTest {

    // Same image as in production
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:19-alpine");

    static {
        // Started once for all the test classes, stopped automatically at the end
        POSTGRES.start();
    }
}
