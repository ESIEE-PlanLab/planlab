package com.planlab.project;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Database access for the projects and their members. Package-private: the rest of the application goes
 * through ProjectService. Native queries for the tables without entity (task, project_member, app_user).
 */
interface ProjectRepository extends JpaRepository<Project, Long> {

    /** A project and the role of a user in it. */
    interface MembershipRow {
        Long getProjectId();

        String getRole();
    }

    /** A member of a project. */
    interface MemberRow {
        Long getUserId();

        String getEmail();

        String getFirstName();

        String getLastName();

        String getRole();
    }

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    /** True if at least one task belongs to this project (native query: Task is in another package). */
    @Query(value = "SELECT EXISTS (SELECT 1 FROM task WHERE project_id = :id)", nativeQuery = true)
    boolean hasTasks(Long id);

    /** Projects in which the user has a role, whatever it is. */
    @Query(
            value = "SELECT p.* FROM project p JOIN project_member m ON m.project_id = p.id"
                    + " WHERE m.user_id = :userId ORDER BY p.id",
            nativeQuery = true)
    List<Project> findByMember(@Param("userId") Long userId);

    @Query(
            value = "SELECT m.project_id AS \"projectId\", r.name AS \"role\""
                    + " FROM project_member m JOIN project_role r ON r.id = m.role_id WHERE m.user_id = :userId",
            nativeQuery = true)
    List<MembershipRow> findMemberships(@Param("userId") Long userId);

    @Query(
            value = "SELECT r.name FROM project_member m JOIN project_role r ON r.id = m.role_id"
                    + " WHERE m.project_id = :projectId AND m.user_id = :userId",
            nativeQuery = true)
    Optional<String> findRole(@Param("projectId") Long projectId, @Param("userId") Long userId);

    @Query(
            value = "SELECT u.id AS \"userId\", u.email AS \"email\", u.first_name AS \"firstName\","
                    + " u.last_name AS \"lastName\", r.name AS \"role\""
                    + " FROM project_member m JOIN app_user u ON u.id = m.user_id"
                    + " JOIN project_role r ON r.id = m.role_id"
                    + " WHERE m.project_id = :projectId ORDER BY r.id, u.last_name, u.first_name",
            nativeQuery = true)
    List<MemberRow> findMembers(@Param("projectId") Long projectId);

    @Modifying
    @Query(
            value = "INSERT INTO project_member (user_id, project_id, role_id)"
                    + " SELECT :userId, :projectId, id FROM project_role WHERE name = :role",
            nativeQuery = true)
    int addMember(@Param("projectId") Long projectId, @Param("userId") Long userId, @Param("role") String role);

    @Modifying
    @Query(
            value = "UPDATE project_member SET role_id = (SELECT id FROM project_role WHERE name = :role)"
                    + " WHERE project_id = :projectId AND user_id = :userId",
            nativeQuery = true)
    int updateMemberRole(
            @Param("projectId") Long projectId, @Param("userId") Long userId, @Param("role") String role);

    @Modifying
    @Query(
            value = "DELETE FROM project_member WHERE project_id = :projectId AND user_id = :userId",
            nativeQuery = true)
    int removeMember(@Param("projectId") Long projectId, @Param("userId") Long userId);
}
