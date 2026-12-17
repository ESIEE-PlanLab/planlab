package com.planlab.user;

/**
 * The user who sends the request, given to the controllers that declare a CurrentUser parameter
 * (see CurrentUserResolver). Also the JSON returned by /api/auth/login and /api/auth/me.
 * Only the global roles are here; the role in a project is given by ProjectService.
 */
public record CurrentUser(
        Long id,
        String email,
        String firstName,
        String lastName,
        boolean admin,
        boolean technical,
        boolean techManager) {

    static CurrentUser from(AppUser user) {
        return new CurrentUser(
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.isAdmin(),
                user.isTechnical(),
                user.isTechManager());
    }
}
