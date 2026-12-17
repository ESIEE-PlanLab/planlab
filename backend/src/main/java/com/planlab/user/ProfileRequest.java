package com.planlab.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Data received to change one's own profile (IU_6). */
public record ProfileRequest(@NotBlank @Size(max = 64) String firstName, @NotBlank @Size(max = 64) String lastName) {}
