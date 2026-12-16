package com.planlab.project;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** A project that still has tasks cannot be deleted. Answered as 409 (Conflict) by the API. */
@ResponseStatus(HttpStatus.CONFLICT)
public class ProjectHasTasksException extends RuntimeException {

    public ProjectHasTasksException(Long id) {
        super("Project " + id + " still has tasks and cannot be deleted");
    }
}
