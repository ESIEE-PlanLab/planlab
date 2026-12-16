package com.planlab.task;

import java.time.LocalDate;

/** Task as sent by the API. Decouples the JSON format from the JPA entity. */
public record TaskResponse(
        Long id,
        String name,
        String description,
        boolean experimental,
        Double estimatedDurationDays,
        LocalDate scheduledDate,
        Task.Status status,
        int minStaff,
        Long projectId) {

    static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getName(),
                task.getDescription(),
                task.isExperimental(),
                task.getEstimatedDurationDays(),
                task.getScheduledDate(),
                task.getStatus(),
                task.getMinStaff(),
                task.getProjectId());
    }
}
