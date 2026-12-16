package com.planlab.project;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
 * A project of the laboratory. Mapped to the "project" table (see db/migration).
 */
@Entity
@Table(name = "project")
public class Project {
    public enum Status {
        ACTIVE,
        PAUSED,
        ARCHIVED,
        CLOSED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private Status status = Status.ACTIVE;

    @Column(name = "estimated_duration_days")
    private Double estimatedDurationDays;

    @Column(name = "started_date", nullable = false)
    private LocalDate startedDate;

    public Long getId() {
        return id;
    }

    public Double getEstimatedDurationDays() {
        return estimatedDurationDays;
    }

    public LocalDate getStartedDate() {
        return startedDate;
    }

    public Status getStatus() {
        return status;
    }

    public String getDescription() {
        return description;
    }

    public String getName() {
        return name;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setStatus(Status status) {
        this.status = status;
    }

    public void setEstimatedDurationDays(Double estimatedDurationDays) {
        this.estimatedDurationDays = estimatedDurationDays;
    }

    public void setStartedDate(LocalDate startedDate) {
        this.startedDate = startedDate;
    }
}
