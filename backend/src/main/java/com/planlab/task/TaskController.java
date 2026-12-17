package com.planlab.task;

import com.planlab.user.CurrentUser;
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
 * REST API of the tasks. Only handles HTTP: the rules are in TaskService and TaskRules.
 * Every route needs the X-User-Id header (401 otherwise). A task the user cannot see gives 404.
 *
 * <pre>
 * GET    /api/tasks                  visible tasks: every experimental task, management tasks of the user's projects
 * GET    /api/tasks/{id}             one task
 * POST   /api/tasks                  create a task                         TG_1, TE_1 (201, 400, 403, 409)
 * PUT    /api/tasks/{id}             replace a task                        TG_3, TE_4 (403, 409 if archived)
 * PATCH  /api/tasks/{id}/status      change only the status                TG_4, TE_3, T_3 (403, 409)
 * DELETE /api/tasks/{id}             delete a task                         T_1, TG_2, TE_2 (204, 403, 409)
 * PUT    /api/tasks/{id}/assignees   assign technical team members         TE_5 (400, 403, 409)
 * POST   /api/tasks/{id}/exchange    give one's place to another member    T_4 (400, 403, 409)
 * </pre>
 */
@RestController
@RequestMapping("/api/tasks")
class TaskController {

    private final TaskService service;

    TaskController(TaskService service) {
        this.service = service;
    }

    @GetMapping
    List<TaskResponse> list(CurrentUser user) {
        return service.findAll(user);
    }

    @GetMapping("/{id}")
    TaskResponse get(@PathVariable Long id, CurrentUser user) {
        return service.get(id, user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    TaskResponse create(@Valid @RequestBody TaskRequest request, CurrentUser user) {
        return service.create(request, user);
    }

    @PutMapping("/{id}")
    TaskResponse update(@PathVariable Long id, @Valid @RequestBody TaskRequest request, CurrentUser user) {
        return service.update(id, request, user);
    }

    @PatchMapping("/{id}/status")
    TaskResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request, CurrentUser user) {
        return service.changeStatus(id, request.status(), user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id, CurrentUser user) {
        service.delete(id, user);
    }

    @PutMapping("/{id}/assignees")
    TaskResponse assign(@PathVariable Long id, @Valid @RequestBody AssigneesRequest request, CurrentUser user) {
        return service.assign(id, request.userIds(), user);
    }

    @PostMapping("/{id}/exchange")
    TaskResponse exchange(@PathVariable Long id, @Valid @RequestBody ExchangeRequest request, CurrentUser user) {
        return service.exchange(id, request.toUserId(), user);
    }
}
