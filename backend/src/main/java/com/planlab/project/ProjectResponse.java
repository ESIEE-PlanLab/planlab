package com.planlab.project;

import java.time.LocalDate;

/**  Project as sent by the API. Decouples the JSON format from the JPA entity*/
public record ProjectResponse(
        Long id,
        String name,
        String description,
        Project.Status status,
        LocalDate startedDate,
        Double estimatedDurationDays) {

    static ProjectResponse from(Project project) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getStatus(),
                project.getStartedDate(),
                project.getEstimatedDurationDays());
    }
}
