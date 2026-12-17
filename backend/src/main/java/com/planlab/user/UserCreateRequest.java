package com.planlab.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Data received to create an account (IU_1). The dates are for temporary staff and are optional. */
public record UserCreateRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank String password,
        @NotBlank @Size(max = 64) String firstName,
        @NotBlank @Size(max = 64) String lastName,
        boolean admin,
        boolean technical,
        boolean techManager,
        LocalDate arrivalDate,
        LocalDate departureDate) {}
