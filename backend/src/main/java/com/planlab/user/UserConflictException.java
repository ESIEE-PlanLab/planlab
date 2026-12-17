package com.planlab.user;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** The request conflicts with the accounts: email already used, same status, own account... (409). */
@ResponseStatus(HttpStatus.CONFLICT)
public class UserConflictException extends RuntimeException {

    public UserConflictException(String message) {
        super(message);
    }
}
