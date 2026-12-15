import type { PROJECT_STATUSES } from './project.constants.ts'

export type ProjectStatus = keyof typeof PROJECT_STATUSES

/** Un projet renvoyé par l'API (ProjectResponse côté backend). */
export interface Project {
  id: number
  name: string
  description: string | null
  status: ProjectStatus
  /** Date au format AAAA-MM-JJ. */
  startedDate: string
  estimatedDurationDays: number | null
}

/**
 * Corps d'un POST ou d'un PUT (ProjectRequest côté backend).
 * Le statut est facultatif : le backend met ACTIVE s'il est absent.
 * Les autres champs sont obligatoires (éventuellement null), car un PUT remplace tout le projet.
 */
export type ProjectInput = Omit<Project, 'id' | 'status'> & { status?: ProjectStatus }

/** CDCF UC20 : seul un projet actif peut être modifié. */
export function isModifiable(project: Pick<Project, 'status'>): boolean {
  return project.status === 'ACTIVE'
}
