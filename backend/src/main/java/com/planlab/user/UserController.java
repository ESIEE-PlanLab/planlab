package com.planlab.user;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST API of the accounts. Only handles HTTP: the rules are in UserService.
 * Every route needs the X-User-Id header (401 otherwise).
 *
 * <pre>
 * GET    /api/users               accounts (all for an administrator, active ones for the others)
 * POST   /api/users               create an account          IU_1  (201, 400, 403, 409 if the email is used)
 * PATCH  /api/users/{id}/status   activate or deactivate     IU_3  (403, 404, 409 if same status)
 * DELETE /api/users/{id}          delete an account          IU_2  (204, 403, 404, 409 if own account)
 * PUT    /api/users/me            change one's own name      IU_6
 * PUT    /api/users/me/password   change one's own password  IU_7  (204, 400 if a check fails)
 * </pre>
 */
@RestController
@RequestMapping("/api/users")
class UserController {

    private final UserService service;

    UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    List<UserResponse> list(CurrentUser user) {
        return service.findAll(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    UserResponse create(@Valid @RequestBody UserCreateRequest request, CurrentUser user) {
        return service.create(request, user);
    }

    @PatchMapping("/{id}/status")
    UserResponse changeStatus(@PathVariable Long id, @Valid @RequestBody UserStatusRequest request, CurrentUser user) {
        return service.setActive(id, request.active(), user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id, CurrentUser user) {
        service.delete(id, user);
    }

    @PutMapping("/me")
    CurrentUser updateProfile(@Valid @RequestBody ProfileRequest request, CurrentUser user) {
        return service.updateProfile(user, request);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@Valid @RequestBody PasswordChangeRequest request, CurrentUser user) {
        service.changePassword(user, request);
    }
}
