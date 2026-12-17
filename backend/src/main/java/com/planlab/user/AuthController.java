package com.planlab.user;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Demo authentication (IU_4, IU_5). Only handles HTTP: the rules are in UserService.
 *
 * <pre>
 * POST /api/auth/login    check the email and password, return the user   (401 if wrong, 403 if disabled)
 * GET  /api/auth/me       user of the X-User-Id header                      (401 if missing or unknown)
 * POST /api/auth/logout   nothing to close on the server: the frontend forgets the user (204)
 * </pre>
 */
@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final UserService service;

    AuthController(UserService service) {
        this.service = service;
    }

    @PostMapping("/login")
    CurrentUser login(@Valid @RequestBody LoginRequest request) {
        return service.authenticate(request.email(), request.password());
    }

    @GetMapping("/me")
    CurrentUser me(CurrentUser user) {
        return user;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout() {
        // No session yet: kept so the frontend already calls the right route when Spring Security arrives.
    }
}
