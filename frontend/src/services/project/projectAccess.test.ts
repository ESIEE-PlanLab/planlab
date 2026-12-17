import { it, expect } from 'vitest'
import { projectAccess, filterProjects, roleLabel, canEditTask } from './projectAccess.ts'
import type { Project } from './project.types.ts'
const base: Project = {
  id: 1,
  name: 'Éprouvettes',
  status: 'ACTIVE',
  startedDate: '2026-12-01',
  description: null,
  estimatedDurationDays: null,
}
const none = {
  admin: false,
  experimental: false,
  management: false,
  edit: false,
  status: false,
  remove: false,
}
it('aucune écriture sans rôle connu, en visite ou sur un projet inactif', () => {
  for (const p of [base, { ...base, role: 'VISITOR' as const }])
    expect(projectAccess(p, false)).toEqual(none)
  // Un projet en pause ne se modifie plus, mais son porteur peut encore changer son état (PJ_5)
  expect(projectAccess({ ...base, role: 'OWNER', status: 'PAUSED' }, false)).toEqual({
    ...none,
    status: true,
  })
})
it('autorise les deux types au porteur et au gestionnaire, la gestion au collaborateur', () => {
  for (const role of ['OWNER', 'MANAGER'] as const)
    expect(projectAccess({ ...base, role }, false)).toEqual({
      ...none,
      experimental: true,
      management: true,
      edit: true,
      status: true,
    })
  expect(projectAccess({ ...base, role: 'COLLABORATOR' }, false)).toEqual({
    ...none,
    management: true,
  })
})
it('donne tous les droits à l’administrateur, seul à pouvoir supprimer un projet', () => {
  expect(projectAccess(base, true)).toEqual({
    admin: true,
    experimental: true,
    management: true,
    edit: true,
    status: true,
    remove: true,
  })
  expect(projectAccess({ ...base, role: 'OWNER' }, false).remove).toBe(false)
})
it('affiche le rôle dans le projet, ou administrateur', () => {
  expect(roleLabel({ ...base, role: 'MANAGER' }, false)).toBe('Gestionnaire')
  expect(roleLabel(base, true)).toBe('Administrateur')
  expect(roleLabel(base, false)).toBe('Non renseigné')
})
it('applique les droits de modification des tâches du backend', () => {
  const management = { experimental: false, projectId: 1 }
  const experimental = { experimental: true, projectId: 1 }
  expect(canEditTask(management, 'researcher', 'COLLABORATOR')).toBe(true)
  expect(canEditTask(management, 'researcher', 'VISITOR')).toBe(false)
  expect(canEditTask(management, 'manager', null)).toBe(false)
  expect(canEditTask(experimental, 'researcher', 'COLLABORATOR')).toBe(false)
  expect(canEditTask(experimental, 'researcher', 'OWNER')).toBe(true)
  expect(canEditTask(experimental, 'manager', null)).toBe(true)
  expect(canEditTask(experimental, 'technician', null)).toBe(false)
  expect(canEditTask(management, 'admin', null)).toBe(true)
})
it('classe les projets et combine recherche, rôle et état', () => {
  const list: Project[] = [
    { ...base, id: 2, name: 'A', status: 'CLOSED' },
    base,
    { ...base, id: 3, name: 'Béton', role: 'MANAGER' },
  ]
  expect(filterProjects(list, '', '', '').map((p) => p.id)).toEqual([3, 1, 2])
  expect(filterProjects(list, ' TON ', 'ACTIVE', 'MANAGER').map((p) => p.id)).toEqual([3])
  expect(filterProjects(list, '', 'ACTIVE', 'UNKNOWN')).toEqual([base])
})
