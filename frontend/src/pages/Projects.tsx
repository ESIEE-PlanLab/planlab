import React, { useEffect, useState } from 'react'
import {
  filterProjects,
  roleLabel,
  roleNames,
  projectAccess,
} from '../services/project/projectAccess.ts'
import '../styles/projects.css'
import { ProjectCreate } from './ProjectCreate.tsx'
import { Plus } from 'lucide-react'
import { Dialog } from '../components/Dialog.jsx'
import { projectService } from '../services/project/project.service.ts'
import { PROJECT_STATUSES } from '../services/project/project.constants.ts'
import type { Project, ProjectStatus } from '../services/project/project.types.ts'

interface ProjectsProps {
  service?: Pick<typeof projectService, 'getAll' | 'create' | 'delete'>
  visitor?: boolean
  onOpen: (project: Project) => void
  createdIds: Set<number>
  onCreated: (project: Project, warning?: string) => void
  /** Appelé après la suppression d'un projet */
  onDeleted: (project: Project) => void
}

/** Onglet Projets : liste des projets. */
export function Projects({
  service = projectService,
  visitor = false,
  onCreated,
  onDeleted,
  onOpen,
  createdIds,
}: ProjectsProps) {
  const [creating, setCreating] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ProjectStatus | ''>('') // '' = tous les états
  const [role, setRole] = useState('')
  const [toDelete, setToDelete] = useState<Project | null>(null) // projet à confirmer avant suppression

  async function load() {
    setLoading(true)
    setError('')
    try {
      const list = await service.getAll()
      setProjects(
        list.map((p) =>
          visitor
            ? { ...p, role: 'VISITOR' as const }
            : createdIds.has(p.id) && !p.role
              ? { ...p, role: 'OWNER' as const }
              : p,
        ),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue.')
    } finally {
      setLoading(false)
    }
  }

  // Charge les projets une seule fois, à l'ouverture de la page.
  useEffect(() => {
    void load()
  }, [])

  /** Appelé par la fenêtre de confirmation. Une erreur (409…) est affichée par Dialog. */
  async function confirmDelete() {
    if (!toDelete) {
      return
    }
    await service.delete(toDelete.id)
    setProjects(projects.filter((project) => project.id !== toDelete.id))
    onDeleted(toDelete)
  }

  const results = filterProjects(projects, search, status, role)
  // Seul un administrateur supprime un projet (PJ_1) : la colonne Actions n'apparaît que pour lui.
  const actions = results.some((p) => projectAccess(p).remove)

  /** Contenu du panneau : chargement, erreur, liste vide ou tableau. */
  function renderContent() {
    if (loading) {
      return (
        <p className="loading" role="status">
          Chargement des projets…
        </p>
      )
    }

    if (error) {
      return (
        <div className="banner error-banner" role="alert">
          {error}
          <button className="button" onClick={load}>
            Réessayer
          </button>
        </div>
      )
    }

    if (projects.length === 0) {
      return <p className="empty">Aucun projet pour le moment.</p>
    }

    if (results.length === 0) {
      return <p className="empty">Aucun projet ne correspond à la recherche.</p>
    }

    return (
      <div className="table-scroll">
        <table className="task-table">
          <thead>
            <tr>
              <th>Projet</th>
              <th>État</th>
              <th>Mon rôle</th>
              <th>Début</th>
              <th>Durée (j)</th>
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {results.map((project) => (
              <tr key={project.id}>
                <td>
                  <button className="text-button project-name" onClick={() => onOpen(project)}>
                    {project.name}
                  </button>
                </td>
                <td>
                  <span className={`status status-${project.status}`}>
                    {PROJECT_STATUSES[project.status]}
                  </span>
                </td>
                <td>{roleLabel(project)}</td>
                <td>{new Date(project.startedDate).toLocaleDateString('fr-FR')}</td>
                {/* « ?? » : affiche « — » si la durée est null */}
                <td>{project.estimatedDurationDays ?? '—'}</td>
                {actions && (
                  <td>
                    {projectAccess(project).remove && (
                      <button className="text-button danger" onClick={() => setToDelete(project)}>
                        Supprimer
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      <section className="panel" aria-label="Projets accessibles">
        <div className="panel-heading project-filters">
          <input
            type="search"
            aria-label="Rechercher par nom"
            placeholder="Rechercher par nom"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filtrer par état"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus | '')}
          >
            <option value="">Tous les états</option>
            {/* Une option par statut : value = 'ACTIVE', label = 'Actif'… */}
            {Object.entries(PROJECT_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrer par rôle"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="">Tous les rôles</option>
            {Object.entries(roleNames).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
            <option value="UNKNOWN">Aucun (administrateur)</option>
          </select>
          {!visitor && (
            <button
              className="button primary"
              onClick={() => setCreating(true)}
              disabled={loading}
              aria-haspopup="dialog"
            >
              <Plus size={16} />
              Créer un projet
            </button>
          )}
        </div>

        {renderContent()}
      </section>

      {!visitor && creating && (
        <ProjectCreate
          service={service}
          projects={projects}
          onCancel={() => setCreating(false)}
          onCreated={(project, warning) => {
            setProjects((list) => [...list, { ...project, role: project.role ?? 'OWNER' }])
            setError('')
            onCreated(project, warning)
          }}
        />
      )}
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
