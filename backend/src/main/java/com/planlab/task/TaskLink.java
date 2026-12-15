package com.planlab.task;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "task_link")
@IdClass(TaskLink.Key.class)
public class TaskLink {

    public static class Key implements Serializable {
        private Long beforeTaskId;
        private Long afterTaskId;

        public Key() {}

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key
                    && Objects.equals(beforeTaskId, key.beforeTaskId)
                    && Objects.equals(afterTaskId, key.afterTaskId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(beforeTaskId, afterTaskId);
        }
    }

    @Id
    @Column(name = "before_task_id")
    private Long beforeTaskId;

    @Id
    @Column(name = "after_task_id")
    private Long afterTaskId;

    @Column(name = "is_flexible", nullable = false)
    private boolean flexible;

    @Column(name = "gap_days")
    private Integer gapDays;

    protected TaskLink() {}

    TaskLink(Long beforeTaskId, Long afterTaskId, boolean flexible, Integer gapDays) {
        this.beforeTaskId = beforeTaskId;
        this.afterTaskId = afterTaskId;
        this.flexible = flexible;
        this.gapDays = gapDays;
    }

    public Long getBeforeTaskId() {
        return beforeTaskId;
    }

    public Long getAfterTaskId() {
        return afterTaskId;
    }

    public boolean isFlexible() {
        return flexible;
    }

    public Integer getGapDays() {
        return gapDays;
    }
}
