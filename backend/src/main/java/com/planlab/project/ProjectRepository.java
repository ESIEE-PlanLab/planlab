package com.planlab.project;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Database access for the projects. Package-private: the rest of the application goes through ProjectService. */
interface ProjectRepository extends JpaRepository<Project, Long> {

    /** True if at least one task belongs to this project (native query: Task is in another package). */
    @Query(value = "SELECT EXISTS (SELECT 1 FROM task WHERE project_id = :id)", nativeQuery = true)
    boolean hasTasks(Long id);
}
