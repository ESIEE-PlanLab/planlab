package com.planlab.task;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TaskLinkRepository extends JpaRepository<TaskLink, TaskLink.Key> {

    @Query("select l from TaskLink l where l.beforeTaskId = :id or l.afterTaskId = :id")
    List<TaskLink> findByTask(@Param("id") Long id);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from TaskLink l where l.beforeTaskId = :id or l.afterTaskId = :id")
    void deleteByTask(@Param("id") Long id);
}
