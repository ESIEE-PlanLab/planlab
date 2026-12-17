package com.planlab.project;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** The user is not a member of the project (404). */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class ProjectMemberNotFoundException extends RuntimeException {

    public ProjectMemberNotFoundException(Long projectId, Long userId) {
        super("User " + userId + " is not a member of project " + projectId);
    }
}
