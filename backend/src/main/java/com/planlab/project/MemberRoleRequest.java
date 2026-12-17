package com.planlab.project;

import jakarta.validation.constraints.NotNull;

/** Data received to change the role of a member, for example a collaborator who becomes manager. */
public record MemberRoleRequest(@NotNull ProjectRole role) {}
