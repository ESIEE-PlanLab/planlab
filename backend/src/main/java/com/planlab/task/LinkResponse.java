package com.planlab.task;

/** A link of a task, seen from this task. */
public record LinkResponse(Long taskId, LinkDirection direction, boolean flexible, Integer gapDays) {

    static LinkResponse from(TaskLink link, Long taskId) {
        boolean linkedIsBefore = link.getAfterTaskId().equals(taskId);
        return new LinkResponse(
                linkedIsBefore ? link.getBeforeTaskId() : link.getAfterTaskId(),
                linkedIsBefore ? LinkDirection.BEFORE : LinkDirection.AFTER,
                link.isFlexible(),
                link.getGapDays());
    }
}
