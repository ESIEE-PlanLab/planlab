package com.planlab.task;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * A link received with a task: the other task, its position, and the kind of link.
 * A flexible link only keeps the order. A fixed link (flexible = false) needs gapDays.
 */
public record LinkRequest(
        @NotNull Long taskId,
        @NotNull LinkDirection direction,
        boolean flexible,
        @PositiveOrZero Integer gapDays) {}
