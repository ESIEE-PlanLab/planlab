/**
 * Les statuts possibles d'un projet (Project.Status côté backend).
 * Pour ajouter un statut : l'ajouter ici ET dans PROJECT_STATUSES (project.constants.ts).
 */
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED'

/** Rôle d'un utilisateur dans un projet (ProjectRole côté backend). */
export type ProjectRole = 'OWNER' | 'MANAGER' | 'COLLABORATOR' | 'VISITOR'

/**
 * Un projet renvoyé par l'API (ProjectResponse côté backend), avec le rôle de l'utilisateur connecté.
 * role est ajouté par ProjectService à partir de GET /projects/mine : null si l'utilisateur n'est pas
 * membre (cas d'un administrateur, qui voit tous les projets).
 */
export interface Project {
  role?: ProjectRole | null
  /** Plus utilisé : un collaborateur peut toujours modifier les tâches de gestion (CDCF 2.4). */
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

/** Un projet de l'utilisateur et son rôle (MyProjectResponse, GET /projects/mine). */
export interface MyProject {
  project: Project
  role: ProjectRole
}

/** Un membre d'un projet (MemberResponse, GET /projects/{id}/members). */
export interface ProjectMember {
  userId: number
  email: string
  firstName: string
  lastName: string
  role: ProjectRole
}

/** Seul un projet actif peut être modifié. */
export function isModifiable(project: Project): boolean {
  return project.status === 'ACTIVE'
}
