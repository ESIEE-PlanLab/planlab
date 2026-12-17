/**
 * Les statuts possibles d'un projet (Project.Status côté backend).
 * Pour ajouter un statut : l'ajouter ici ET dans PROJECT_STATUSES (project.constants.ts).
 */
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED'

/** Un projet renvoyé par l'API (ProjectResponse côté backend). */
export type ProjectRole = 'OWNER' | 'MANAGER' | 'COLLABORATOR' | 'VISITOR'

export interface Project {
  role?: ProjectRole | null
  canEdit?: boolean
  id: number
  name: string
  description: string | null
  status: ProjectStatus
  /** Date au format AAAA-MM-JJ. */
  startedDate: string
  estimatedDurationDays: number | null
}

/**
 * Ce qu'on envoie à l'API pour créer (POST) ou modifier (PUT) un projet (ProjectRequest côté backend).
 * Pas d'id : c'est le backend qui le choisit.
 * Le statut est facultatif (le « ? ») : le backend met ACTIVE s'il est absent.
 */
export interface ProjectInput {
  name: string
  description: string | null
  status?: ProjectStatus
  startedDate: string
  estimatedDurationDays: number | null
}

/** Seul un projet actif peut être modifié. */
export function isModifiable(project: Project): boolean {
  return project.status === 'ACTIVE'
}
