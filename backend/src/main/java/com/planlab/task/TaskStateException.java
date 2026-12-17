package com.planlab.task;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** The status of the task does not allow this action, for example starting a task not validated yet (409). */
@ResponseStatus(HttpStatus.CONFLICT)
public class TaskStateException extends RuntimeException {

    public TaskStateException(String message) {
        super(message);
    }
}
