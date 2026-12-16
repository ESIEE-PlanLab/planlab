package com.planlab.task;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * Data received to create or replace a task.
 * An omitted status or min staff takes its default value (CREATED, 1).
 * The project is optional; if given, it must exist (404 otherwise).
 */
public record TaskRequest(
        @NotBlank @Size(max = 255) String name,
        @NotBlank String description,
        boolean experimental,
        @NotBlank @Size(max = 32) String activityType,
        @Positive Double estimatedDurationDays,
        LocalDate scheduledDate,
        boolean dateFlexible,
        LocalDate latestDate,
        Task.Status status,
        @Min(1) Integer minStaff,
        Long projectId,
        @Valid List<LinkRequest> links) {}
