package com.planlab.task;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** An archived task can no longer be changed. Answered as 409 (Conflict) by the API. */
@ResponseStatus(HttpStatus.CONFLICT)
public class TaskArchivedException extends RuntimeException {

    public TaskArchivedException(Long id) {
        super("Task " + id + " is archived and can no longer be changed");
    }
}
