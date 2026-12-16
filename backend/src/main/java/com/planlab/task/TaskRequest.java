package com.planlab.task;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Data received to create or replace a task.
 * An omitted status or min staff takes its default value (CREATED, 1).
 * The project is optional; if given, it must exist (404 otherwise).
 */
public record TaskRequest(
        @NotBlank @Size(max = 255) String name,
        String description,
        boolean experimental,
        @Positive Double estimatedDurationDays,
        LocalDate scheduledDate,
        Task.Status status,
        @Min(1) Integer minStaff,
        Long projectId) {}
