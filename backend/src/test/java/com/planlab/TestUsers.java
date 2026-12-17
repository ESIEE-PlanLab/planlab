package com.planlab;

import com.planlab.user.CurrentUser;

/** Users of the tests. Same ids as src/test/resources/test-users.sql. */
public final class TestUsers {

    public static final String HEADER = "X-User-Id";
    public static final String PASSWORD = "PlanLab#2027";

    public static final CurrentUser ADMIN =
            new CurrentUser(1001L, "test.admin@planlab.fr", "Test", "Admin", true, false, false);
    public static final CurrentUser TECH_MANAGER =
            new CurrentUser(1002L, "test.techmanager@planlab.fr", "Test", "TechManager", false, true, true);
    public static final CurrentUser TECHNICIAN =
            new CurrentUser(1003L, "test.technician@planlab.fr", "Test", "Technician", false, true, false);
    public static final CurrentUser RESEARCHER =
            new CurrentUser(1004L, "test.researcher@planlab.fr", "Test", "Researcher", false, false, false);

    private TestUsers() {}
}
