package com.planlab.project;

import jakarta.validation.constraints.NotNull;

/** Data received to add a member to a project (PJ_7). Without role, the member is a COLLABORATOR. */
public record MemberRequest(@NotNull Long userId, ProjectRole role) {}
