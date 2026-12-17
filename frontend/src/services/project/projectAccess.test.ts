import { it, expect } from 'vitest'
import { projectAccess, filterProjects } from './projectAccess.ts'
import type { Project } from './project.types.ts'
const base: Project = {
  id: 1,
  name: 'Éprouvettes',
  status: 'ACTIVE',
  startedDate: '2026-12-01',
  description: null,
  estimatedDurationDays: null,
}
it('aucune écriture sans rôle connu, en visite ou sur un projet inactif', () => {
  for (const p of [
    base,
    { ...base, role: 'VISITOR' as const },
    { ...base, role: 'OWNER' as const, status: 'PAUSED' as const },
    { ...base, role: 'COLLABORATOR' as const },
  ])
    expect(projectAccess(p)).toEqual({ experimental: false, management: false, remove: false })
})
it('autorise les deux types au porteur et au gestionnaire, uniquement la gestion au collaborateur éditeur', () => {
  for (const role of ['OWNER', 'MANAGER'] as const)
    expect(projectAccess({ ...base, role })).toMatchObject({ management: true, experimental: true })
  expect(projectAccess({ ...base, role: 'COLLABORATOR', canEdit: true })).toEqual({
    management: true,
    experimental: false,
    remove: false,
  })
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
