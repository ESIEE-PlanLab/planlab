import type { Project, ProjectRole } from './project.types.ts'
export const roleNames: Record<ProjectRole, string> = {
  OWNER: 'Porteur de projet',
  MANAGER: 'Gestionnaire',
  COLLABORATOR: 'Collaborateur',
  VISITOR: 'Visiteur',
}
export function projectAccess(project: Project) {
  const active = project.status === 'ACTIVE'
  const lead = project.role === 'OWNER' || project.role === 'MANAGER'
  return {
    experimental: active && lead,
    management: active && (lead || (project.role === 'COLLABORATOR' && project.canEdit === true)),
    remove: active && project.role === 'OWNER',
  }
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
