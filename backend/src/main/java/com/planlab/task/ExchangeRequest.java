package com.planlab.task;

import jakarta.validation.constraints.NotNull;

/** Technical team member who takes the place of the user in an experimental task (T_4). */
public record ExchangeRequest(@NotNull Long toUserId) {}
