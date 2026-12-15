package com.planlab.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ProjectRequest(
        @NotBlank @Size(max = 255) String name,
        String description,
        Project.Status status,
        @NotNull LocalDate startedDate,
        @Positive Double estimatedDurationDays) {}
