package com.planlab.project;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** Only an active project can be changed. Answered as 409 (Conflict) by the API. */
@ResponseStatus(HttpStatus.CONFLICT)
public class ProjectNotActiveException extends RuntimeException {

    public ProjectNotActiveException(Long id) {
        super("Project " + id + " is not active and can no longer be changed");
    }
}
