package com.planlab.project;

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
 * REST API of the projects and their members. Only handles HTTP: the rules are in ProjectService.
 * Every route needs the X-User-Id header (401 otherwise). A project the user cannot see gives 404.
 *
 * <pre>
 * GET    /api/projects                          visible projects (all for an administrator)
 * GET    /api/projects/mine                     projects of the user with their role         PL_1
 * GET    /api/projects/{id}                     one project
 * POST   /api/projects                          create a project, the user becomes owner     PJ_3 (201, 409 if the name is used)
 * PUT    /api/projects/{id}                     replace a project                            PJ_4 (403, 409 if not active)
 * PATCH  /api/projects/{id}/status              pause, resume, close or archive              PJ_5 (403, 409)
 * DELETE /api/projects/{id}                     delete a project, administrators only        PJ_1 (204, 403, 409 if it has tasks)
 * GET    /api/projects/{id}/members             members and their role
 * POST   /api/projects/{id}/members             add a member                                 PJ_7 (201, 403, 409)
 * PUT    /api/projects/{id}/members/{userId}    change the role of a member                  (403, 404, 409)
 * DELETE /api/projects/{id}/members/{userId}    remove a member                              PJ_8 (204, 403, 404, 409)
 * </pre>
 */
@RestController
@RequestMapping("/api/projects")
class ProjectController {

    private final ProjectService service;

    ProjectController(ProjectService service) {
        this.service = service;
    }

    @GetMapping
    List<ProjectResponse> list(CurrentUser user) {
        return service.findAll(user);
    }

    @GetMapping("/mine")
    List<MyProjectResponse> mine(CurrentUser user) {
        return service.findMine(user);
    }

    @GetMapping("/{id}")
    ProjectResponse get(@PathVariable Long id, CurrentUser user) {
        return service.get(id, user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ProjectResponse create(@Valid @RequestBody ProjectRequest request, CurrentUser user) {
        return service.create(request, user);
    }

    @PutMapping("/{id}")
    ProjectResponse update(@PathVariable Long id, @Valid @RequestBody ProjectRequest request, CurrentUser user) {
        return service.update(id, request, user);
    }

    @PatchMapping("/{id}/status")
    ProjectResponse changeStatus(
            @PathVariable Long id, @Valid @RequestBody ProjectStatusRequest request, CurrentUser user) {
        return service.changeStatus(id, request.status(), user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id, CurrentUser user) {
        service.delete(id, user);
    }

    @GetMapping("/{id}/members")
    List<MemberResponse> members(@PathVariable Long id, CurrentUser user) {
        return service.members(id, user);
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    MemberResponse addMember(@PathVariable Long id, @Valid @RequestBody MemberRequest request, CurrentUser user) {
        return service.addMember(id, request, user);
    }

    @PutMapping("/{id}/members/{userId}")
    MemberResponse changeMemberRole(
            @PathVariable Long id,
            @PathVariable Long userId,
            @Valid @RequestBody MemberRoleRequest request,
            CurrentUser user) {
        return service.changeMemberRole(id, userId, request.role(), user);
    }

    @DeleteMapping("/{id}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(@PathVariable Long id, @PathVariable Long userId, CurrentUser user) {
        service.removeMember(id, userId, user);
    }
}
