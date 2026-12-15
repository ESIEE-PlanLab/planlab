import React, { useEffect, useState } from 'react'
import { Dialog } from '../components/Dialog.jsx'
import { projectService } from '../services/project/project.service.ts'
import { PROJECT_STATUSES } from '../services/project/project.constants.ts'
import type { Project, ProjectStatus } from '../services/project/project.types.ts'

interface ProjectsProps {
  /** Appelé par le bouton « Créer un projet » (étape 5). */
  onCreate: () => void
  /** Appelé après la suppression d'un projet. */
  onDeleted: (project: Project) => void
}

/** Onglet Projets : liste des projets (CDCG § 6.2, figure 8). */
export function Projects({ onCreate, onDeleted }: ProjectsProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ProjectStatus | ''>('')
  const [toDelete, setToDelete] = useState<Project | null>(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setProjects(await projectService.getAll())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  /** Appelé par la fenêtre de confirmation. Une erreur (409…) est affichée par Dialog. */
  async function confirmDelete() {
    if (!toDelete) {
      return
    }
    await projectService.delete(toDelete.id)
    setProjects(projects.filter((project) => project.id !== toDelete.id))
    onDeleted(toDelete)
  }

  const results = projects.filter(
    (project) =>
      project.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (status === '' || project.status === status),
  )

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Projets</h1>
          <p>Projets auxquels vous avez accès</p>
        </div>
        <button className="button primary" onClick={onCreate}>
          + Créer un projet
        </button>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <input
            type="search"
            aria-label="Rechercher un projet"
            placeholder="Rechercher un projet"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filtrer par état"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus | '')}
          >
            <option value="">Tous les états</option>
            {Object.entries(PROJECT_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="loading" role="status">
            Chargement des projets…
          </p>
        ) : error ? (
          <div className="banner error-banner" role="alert">
            {error}
            <button className="button" onClick={load}>
              Réessayer
            </button>
          </div>
        ) : results.length === 0 ? (
          <p className="empty">
            {projects.length === 0
              ? 'Aucun projet pour le moment.'
              : 'Aucun projet ne correspond à la recherche.'}
          </p>
        ) : (
          <div className="table-scroll">
            <table className="task-table">
              <thead>
                <tr>
                  <th>Projet</th>
                  <th>État</th>
                  <th>Début</th>
                  <th>Durée (j)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {results.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>
                      <span className={`status status-${project.status}`}>
                        {PROJECT_STATUSES[project.status]}
                      </span>
                    </td>
                    <td>{new Date(project.startedDate).toLocaleDateString('fr-FR')}</td>
                    <td>{project.estimatedDurationDays ?? '—'}</td>
                    <td>
                      <button className="text-button danger" onClick={() => setToDelete(project)}>
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toDelete && (
        <Dialog
          title={`Supprimer le projet « ${toDelete.name} » ?`}
          submitLabel="Confirmer la suppression"
          onSave={confirmDelete}
          onClose={() => setToDelete(null)}
        >
          <p>
            La suppression est définitive. Un projet qui contient encore des tâches ne peut pas être
            supprimé : supprimez d’abord ses tâches.
          </p>
        </Dialog>
      )}
    </>
  )
}
