package com.planlab.project;

/**
 * Role of a user in one project (CDCF 2.4 and glossary). Same names as the project_role table.
 * OWNER: porteur de projet, who created it. MANAGER: gestionnaire, same rights as the owner.
 * COLLABORATOR: works on the management tasks. VISITOR: read only.
 */
public enum ProjectRole {
    OWNER,
    MANAGER,
    COLLABORATOR,
    VISITOR;

    /** Changing the project, its members and its experimental tasks. */
    public boolean managesProject() {
        return this == OWNER || this == MANAGER;
    }

    /** Creating and changing the management tasks of the project. */
    public boolean editsManagementTasks() {
        return this != VISITOR;
    }
}
