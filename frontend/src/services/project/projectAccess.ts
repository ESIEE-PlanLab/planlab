import { isAdminSession } from '../sessionFetch.ts'
import type { Project, ProjectRole } from './project.types.ts'

export const roleNames: Record<ProjectRole, string> = {
  OWNER: 'Porteur de projet',
  MANAGER: 'Gestionnaire',
  COLLABORATOR: 'Collaborateur',
  VISITOR: 'Visiteur',
}

/**
 * Ce que l'utilisateur peut faire sur un projet (CDCF 2.4). Mêmes règles que le backend, qui reste
 * juge : une action interdite y renvoie 403 même si le bouton est affiché.
 * - experimental : créer des tâches expérimentales (porteur, gestionnaires) ;
 * - management : créer et modifier des tâches de gestion (porteur, gestionnaires, collaborateurs) ;
 * - edit : modifier le projet et ses membres (porteur, gestionnaires), s'il est actif ;
 * - status : changer l'état du projet (porteur, gestionnaires), même s'il n'est plus actif ;
 * - remove : supprimer le projet (administrateurs seulement, PJ_1).
 * Un administrateur a tous les droits, même s'il n'est pas membre du projet.
 */
export function projectAccess(project: Project, admin: boolean = isAdminSession()) {
  const active = project.status === 'ACTIVE'
  const lead = admin || project.role === 'OWNER' || project.role === 'MANAGER'
  return {
    admin,
    experimental: active && lead,
    management: active && (lead || project.role === 'COLLABORATOR'),
    edit: active && lead,
    status: lead,
    remove: admin,
  }
}

/** Libellé du rôle de l'utilisateur dans le projet. */
export function roleLabel(project: Project, admin: boolean = isAdminSession()) {
  if (project.role) return roleNames[project.role]
  return admin ? 'Administrateur' : 'Non renseigné'
}

/** Champs d'une tâche utiles pour ses droits. */
interface TaskRights {
  experimental?: boolean
  projectId?: number | null
}

/**
 * Vrai si l'utilisateur peut modifier la tâche (TG_3, TE_4), comme TaskRules côté backend :
 * - tâche de gestion : porteur, gestionnaires et collaborateurs du projet ;
 * - tâche expérimentale : porteur, gestionnaires et responsable technique ;
 * - un administrateur peut tout modifier.
 * userRole est le rôle global (session.js), projectRole le rôle dans le projet de la tâche.
 */
export function canEditTask(
  task: TaskRights,
  userRole: string,
  projectRole?: ProjectRole | null,
): boolean {
  if (userRole === 'admin') return true
  if (task.experimental) {
    return userRole === 'manager' || projectRole === 'OWNER' || projectRole === 'MANAGER'
  }
  return !!projectRole && projectRole !== 'VISITOR'
}

const order = ['ACTIVE', 'PAUSED', 'CLOSED', 'ARCHIVED']
export function filterProjects(projects: Project[], search: string, status: string, role: string) {
  const query = search.trim().toLocaleLowerCase('fr')
  return projects
    .filter(
      (p) =>
        p.name.toLocaleLowerCase('fr').includes(query) &&
        (!status || p.status === status) &&
        (!role || (p.role ?? 'UNKNOWN') === role),
    )
    .sort(
      (a, b) =>
        order.indexOf(a.status) - order.indexOf(b.status) ||
        a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }),
    )
}
