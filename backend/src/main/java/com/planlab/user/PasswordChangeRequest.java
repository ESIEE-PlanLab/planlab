package com.planlab.user;

import jakarta.validation.constraints.NotBlank;

/** Data received to change one's own password (IU_7). */
public record PasswordChangeRequest(
        @NotBlank String currentPassword, @NotBlank String newPassword, @NotBlank String confirmation) {}
