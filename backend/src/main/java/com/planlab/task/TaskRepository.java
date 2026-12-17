package com.planlab.task;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Database access for the tasks and their assignments. Package-private: the rest of the application goes
 * through TaskService. Native queries for task_assignment, which has no entity.
 */
interface TaskRepository extends JpaRepository<Task, Long> {

    /** One user assigned to one task. */
    interface AssignmentRow {
        Long getTaskId();

        Long getUserId();
    }

    @Query(
            value = "SELECT task_id AS \"taskId\", user_id AS \"userId\" FROM task_assignment ORDER BY user_id",
            nativeQuery = true)
    List<AssignmentRow> findAllAssignments();

    @Query(
            value = "SELECT user_id FROM task_assignment WHERE task_id = :taskId ORDER BY user_id",
            nativeQuery = true)
    List<Long> findAssigneeIds(@Param("taskId") Long taskId);

    @Query(value = "SELECT task_id FROM task_assignment WHERE user_id = :userId", nativeQuery = true)
    List<Long> findAssignedTaskIds(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM task_assignment WHERE task_id = :taskId", nativeQuery = true)
    int clearAssignees(@Param("taskId") Long taskId);

    @Modifying
    @Query(value = "INSERT INTO task_assignment (user_id, task_id) VALUES (:userId, :taskId)", nativeQuery = true)
    int assign(@Param("taskId") Long taskId, @Param("userId") Long userId);

    @Modifying
    @Query(
            value = "DELETE FROM task_assignment WHERE task_id = :taskId AND user_id = :userId",
            nativeQuery = true)
    int unassign(@Param("taskId") Long taskId, @Param("userId") Long userId);
}
