package com.planlab.project;

/** A member of a project as sent by the API. */
public record MemberResponse(Long userId, String email, String firstName, String lastName, ProjectRole role) {

    static MemberResponse from(ProjectRepository.MemberRow row) {
        return new MemberResponse(
                row.getUserId(), row.getEmail(), row.getFirstName(), row.getLastName(),
                ProjectRole.valueOf(row.getRole()));
    }
}
