package com.planlab.task;

import jakarta.validation.constraints.NotNull;

/** Data received to change only the status of a task. */
public record StatusRequest(@NotNull Task.Status status) {}
