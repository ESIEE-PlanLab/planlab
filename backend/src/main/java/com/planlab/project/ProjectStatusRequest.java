package com.planlab.project;

import jakarta.validation.constraints.NotNull;

/** Data received to change only the status of a project (PJ_5). */
public record ProjectStatusRequest(@NotNull Project.Status status) {}
