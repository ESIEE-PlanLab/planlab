package com.planlab.user;

import jakarta.validation.constraints.NotNull;

/** Data received to activate or deactivate an account (IU_3). */
public record UserStatusRequest(@NotNull Boolean active) {}
