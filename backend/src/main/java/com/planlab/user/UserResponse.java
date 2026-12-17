package com.planlab.user;

import java.time.LocalDate;

/** User as sent by /api/users. The password hash is never sent. */
public record UserResponse(
        Long id,
        String email,
        String firstName,
        String lastName,
        boolean admin,
        boolean technical,
        boolean techManager,
        boolean active,
        LocalDate arrivalDate,
        LocalDate departureDate) {

    static UserResponse from(AppUser user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.isAdmin(),
                user.isTechnical(),
                user.isTechManager(),
                user.isActive(),
                user.getArrivalDate(),
                user.getDepartureDate());
    }
}
