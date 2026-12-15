package com.planlab.project;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Business rules for projects (CDCF UC16 and UC20). */
@Service
@Transactional(readOnly = true)
public class ProjectService {

    private final ProjectRepository projects;

    ProjectService(ProjectRepository projects) {
        this.projects = projects;
    }

    public List<ProjectResponse> findAll() {
        return projects.findAll(Sort.by("id")).stream()
                .map(ProjectResponse::from)
                .toList();
    }

    public ProjectResponse get(Long id) {
        return ProjectResponse.from(find(id));
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        var project = new Project();
        apply(request, project);
        return ProjectResponse.from(projects.save(project));
    }

    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request) {
        Project project = findModifiable(id);
        apply(request, project);
        return ProjectResponse.from(project);
    }

    /** Throws ProjectNotFoundException (404) if no project has this id. Used by TaskService. */
    public void checkExists(Long id) {
        if (!projects.existsById(id)) {
            throw new ProjectNotFoundException(id);
        }
    }

    /** A project that still has tasks cannot be deleted (409): its tasks must be deleted first. */
    @Transactional
    public void delete(Long id) {
        Project project = find(id);
        if (projects.hasTasks(id)) {
            throw new ProjectHasTasksException(id);
        }
        projects.delete(project);
    }

    private Project find(Long id) {
        return projects.findById(id).orElseThrow(() -> new ProjectNotFoundException(id));
    }

    /** CDCF UC20: a project can only be changed while it is active. */
    private Project findModifiable(Long id) {
        Project project = find(id);
        if (project.getStatus() != Project.Status.ACTIVE) {
            throw new ProjectNotActiveException(id);
        }
        return project;
    }

    private static void apply(ProjectRequest request, Project project) {
        project.setName(request.name());
        project.setDescription(request.description());
        project.setStatus(request.status() != null ? request.status() : Project.Status.ACTIVE);
        project.setStartedDate(request.startedDate());
        project.setEstimatedDurationDays(request.estimatedDurationDays());
    }
}
