package com.planlab.task;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

/** A task of the laboratory. Mapped to the "task" table (see db/migration). */
@Entity
@Table(name = "task")
public class Task {

    /** Same values as the CHECK constraint of the "status" column. */
    public enum Status {
        CREATED,
        VALIDATED,
        REFUSED,
        CANCELLED,
        IN_PROGRESS,
        DONE,
        ARCHIVED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Column(name = "is_experimental", nullable = false)
    private boolean experimental;

    @Column(name = "activity_type", length = 32)
    private String activityType;

    @Column(name = "estimated_duration_days")
    private Double estimatedDurationDays;

    @Column(name = "scheduled_date")
    private LocalDate scheduledDate;

    @Column(name = "is_date_flexible", nullable = false)
    private boolean dateFlexible;

    @Column(name = "latest_date")
    private LocalDate latestDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private Status status = Status.CREATED;

    @Column(name = "min_staff", nullable = false)
    private int minStaff = 1;

    /** Id of the project of the task */
    @Column(name = "project_id")
    private Long projectId;

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isExperimental() {
        return experimental;
    }

    public void setExperimental(boolean experimental) {
        this.experimental = experimental;
    }

    public String getActivityType() {
        return activityType;
    }

    public void setActivityType(String activityType) {
        this.activityType = activityType;
    }

    public Double getEstimatedDurationDays() {
        return estimatedDurationDays;
    }

    public void setEstimatedDurationDays(Double estimatedDurationDays) {
        this.estimatedDurationDays = estimatedDurationDays;
    }

    public LocalDate getScheduledDate() {
        return scheduledDate;
    }

    public void setScheduledDate(LocalDate scheduledDate) {
        this.scheduledDate = scheduledDate;
    }

    public boolean isDateFlexible() {
        return dateFlexible;
    }

    public void setDateFlexible(boolean dateFlexible) {
        this.dateFlexible = dateFlexible;
    }

    public LocalDate getLatestDate() {
        return latestDate;
    }

    public void setLatestDate(LocalDate latestDate) {
        this.latestDate = latestDate;
    }

    public Status getStatus() {
        return status;
    }

    public void setStatus(Status status) {
        this.status = status;
    }

    public int getMinStaff() {
        return minStaff;
    }

    public void setMinStaff(int minStaff) {
        this.minStaff = minStaff;
    }

    public Long getProjectId() {
        return projectId;
    }

    public void setProjectId(Long projectId) {
        this.projectId = projectId;
    }
}
