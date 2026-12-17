package com.planlab.task;

import jakarta.validation.constraints.NotNull;
import java.util.List;

/** Technical team members to assign to an experimental task (TE_5). Replaces the current assignment. */
public record AssigneesRequest(@NotNull List<Long> userIds) {}
