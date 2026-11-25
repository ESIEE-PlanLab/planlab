package com.planlab;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Toute l'API. CORS ouvert pour que n'importe quel front puisse s'y brancher. */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    interface ProjectRepository extends JpaRepository<Project, Long> {
    }

    interface TacheRepository extends JpaRepository<Tache, Long> {
        List<Tache> findByProject_Id(Long projectId);
    }

    record StatutRequest(Tache.Statut statut) {
    }

    private final ProjectRepository projects;
    private final TacheRepository taches;

    ApiController(ProjectRepository projects, TacheRepository taches) {
        this.projects = projects;
        this.taches = taches;
    }

    @GetMapping("/projects")
    List<Project> listProjects() {
        return projects.findAll();
    }

    @PostMapping("/projects")
    @ResponseStatus(HttpStatus.CREATED)
    Project createProject(@RequestBody Project p) {
        p.id = null;
        return projects.save(p);
    }

    @GetMapping("/projects/{id}")
    Project getProject(@PathVariable Long id) {
        return projects.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/projects/{id}/taches")
    List<Tache> listTaches(@PathVariable Long id) {
        return taches.findByProject_Id(id);
    }

    @PostMapping("/projects/{id}/taches")
    @ResponseStatus(HttpStatus.CREATED)
    Tache createTache(@PathVariable Long id, @RequestBody Tache t) {
        t.id = null;
        t.project = getProject(id);
        return taches.save(t);
    }

    @PatchMapping("/taches/{id}")
    Tache updateStatut(@PathVariable Long id, @RequestBody StatutRequest req) {
        Tache t = taches.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        t.statut = req.statut();
        return taches.save(t);
    }
}
