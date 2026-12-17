package com.planlab.user;

import jakarta.validation.constraints.NotBlank;

/** Data received by POST /api/auth/login (IU_4). */
public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
