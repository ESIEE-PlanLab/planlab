package com.planlab.project;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** The request conflicts with the project: name already used, same status, already a member... (409). */
@ResponseStatus(HttpStatus.CONFLICT)
public class ProjectConflictException extends RuntimeException {

    public ProjectConflictException(String message) {
        super(message);
    }
}
