import { afterEach, expect, it, vi } from 'vitest'
import {
  PROJECT_STATUSES,
  PROJECT_HAS_TASKS,
  PROJECT_INVALID,
  PROJECT_NOT_ACTIVE,
  PROJECT_NOT_FOUND,
  PROJECTS_LOAD_FAILED,
} from './project.constants.ts'
import { ProjectService } from './project.service.ts'
import { isModifiable, type Project, type ProjectStatus } from './project.types.ts'

const project: Project = {
  id: 7,
  name: 'Bétons recyclés',
  description: null,
  status: 'ACTIVE',
  startedDate: '2027-01-04',
  estimatedDurationDays: 90,
}
const { id, status, ...input } = project

// Service de test avec sa propre adresse : on vérifie ainsi que le constructeur est bien utilisé
const service = new ProjectService('http://test/api')

/** Remplace fetch par une fausse API qui répond `code`, avec le projet en JSON sauf pour un 204. */
function mockApi(code = 200) {
  // Une nouvelle Response à chaque appel : son contenu ne se lit qu'une fois
  const fetch = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(code === 204 ? null : JSON.stringify(project), { status: code }),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => vi.unstubAllGlobals())

it('appelle la bonne route pour chaque action', async () => {
  const fetch = mockApi()
  await service.getAll()
  await service.get(id)
  await service.create(input)
  await service.update(id, input)
  await service.delete(id)
  const calls = fetch.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${url}`)
  expect(calls).toEqual([
    'GET http://test/api/projects',
    'GET http://test/api/projects/7',
    'POST http://test/api/projects',
    'PUT http://test/api/projects/7',
    'DELETE http://test/api/projects/7',
  ])
})

it('envoie le projet en JSON et renvoie la réponse', async () => {
  const fetch = mockApi(201)
  expect(await service.create(input)).toEqual(project)
  expect(fetch.mock.calls[0][1]?.body).toBe(JSON.stringify(input))
})

it('ne renvoie rien après une suppression', async () => {
  mockApi(204)
  expect(await service.delete(id)).toBeUndefined()
})

it('donne un message propre à chaque erreur', async () => {
  mockApi(409)
  await expect(service.update(id, input)).rejects.toThrow(PROJECT_NOT_ACTIVE)
  await expect(service.delete(id)).rejects.toThrow(PROJECT_HAS_TASKS)
  mockApi(404)
  await expect(service.get(id)).rejects.toThrow(PROJECT_NOT_FOUND)
  mockApi(400)
  await expect(service.create(input)).rejects.toThrow(PROJECT_INVALID)
  mockApi(500)
  await expect(service.getAll()).rejects.toThrow(PROJECTS_LOAD_FAILED)
})

it('seul un projet actif est modifiable (UC20)', () => {
  const statuses = Object.keys(PROJECT_STATUSES) as ProjectStatus[]
  expect(statuses.filter((s) => isModifiable({ status: s }))).toEqual(['ACTIVE'])
  expect(status).toBe('ACTIVE')
})
