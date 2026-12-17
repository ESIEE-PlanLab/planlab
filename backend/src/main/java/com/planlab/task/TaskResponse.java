package com.planlab.task;

import java.time.LocalDate;
import java.util.List;

/** Task as sent by the API. Decouples the JSON format from the JPA entity. */
public record TaskResponse(
        Long id,
        String name,
        String description,
        boolean experimental,
        String activityType,
        Double estimatedDurationDays,
        LocalDate scheduledDate,
        boolean dateFlexible,
        LocalDate latestDate,
        Task.Status status,
        int minStaff,
        Long projectId,
        List<LinkResponse> links,
        List<Long> assigneeIds) {

    static TaskResponse from(Task task, List<TaskLink> links) {
        return from(task, links, List.of());
    }

    static TaskResponse from(Task task, List<TaskLink> links, List<Long> assigneeIds) {
        return new TaskResponse(
                task.getId(),
                task.getName(),
                task.getDescription(),
                task.isExperimental(),
                task.getActivityType(),
                task.getEstimatedDurationDays(),
                task.getScheduledDate(),
                task.isDateFlexible(),
                task.getLatestDate(),
                task.getStatus(),
                task.getMinStaff(),
                task.getProjectId(),
                links.stream()
                        .map(link -> LinkResponse.from(link, task.getId()))
                        .toList(),
                assigneeIds);
    }
}
