package com.planlab.task;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules of the tasks. The controller only handles HTTP and calls this service.
 *
 * Rule: an ARCHIVED task can no longer be changed (neither its data nor its status).
 * It can still be deleted.
 */
@Service
@Transactional(readOnly = true)
public class TaskService {

    private final TaskRepository tasks;

    TaskService(TaskRepository tasks) {
        this.tasks = tasks;
    }

    public List<TaskResponse> findAll() {
        return tasks.findAll(Sort.by("id")).stream().map(TaskResponse::from).toList();
    }

    public TaskResponse get(Long id) {
        return TaskResponse.from(find(id));
    }

    @Transactional
    public TaskResponse create(TaskRequest request) {
        Task task = new Task();
        apply(request, task);
        return TaskResponse.from(tasks.save(task));
    }

    @Transactional
    public TaskResponse update(Long id, TaskRequest request) {
        Task task = findModifiable(id);
        apply(request, task);
        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse changeStatus(Long id, Task.Status status) {
        Task task = findModifiable(id);
        task.setStatus(status);
        return TaskResponse.from(task);
    }

    @Transactional
    public void delete(Long id) {
        tasks.delete(find(id));
    }

    private Task find(Long id) {
        return tasks.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    private Task findModifiable(Long id) {
        Task task = find(id);
        if (task.getStatus() == Task.Status.ARCHIVED) {
            throw new TaskArchivedException(id);
        }
        return task;
    }

    private static void apply(TaskRequest request, Task task) {
        task.setName(request.name());
        task.setDescription(request.description());
        task.setExperimental(request.experimental());
        task.setEstimatedDurationDays(request.estimatedDurationDays());
        task.setScheduledDate(request.scheduledDate());
        task.setStatus(request.status() != null ? request.status() : Task.Status.CREATED);
        task.setMinStaff(request.minStaff() != null ? request.minStaff() : 1);
    }
}
