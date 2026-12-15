package com.planlab.task;

import org.springframework.data.jpa.repository.JpaRepository;

/** Database access for the tasks. Package-private: the rest of the application goes through TaskService. */
interface TaskRepository extends JpaRepository<Task, Long> {}
