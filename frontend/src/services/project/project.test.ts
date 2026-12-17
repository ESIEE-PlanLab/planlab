import { afterEach, expect, it, vi } from 'vitest'
import {
  PROJECT_HAS_TASKS,
  PROJECT_INVALID,
  PROJECT_NOT_ACTIVE,
  PROJECT_NOT_FOUND,
  PROJECTS_LOAD_FAILED,
} from './project.constants.ts'
import { ProjectService } from './project.service.ts'
import { isModifiable, type Project, type ProjectInput } from './project.types.ts'

// Un projet tel que l'API le renvoie
const project: Project = {
  id: 7,
  name: 'Bétons recyclés',
  description: null,
  status: 'ACTIVE',
  startedDate: '2027-01-04',
  estimatedDurationDays: 90,
}

// Ce que l'on envoie pour créer ou modifier ce projet (sans id ni statut)
const input: ProjectInput = {
  name: 'Bétons recyclés',
  description: null,
  startedDate: '2027-01-04',
  estimatedDurationDays: 90,
}

// Service de test avec sa propre adresse : on vérifie ainsi que le constructeur est bien utilisé
const service = new ProjectService('http://test/api')

/**
 * Remplace fetch par une fausse API qui répond toujours avec le code `code`.
 * Elle renvoie le projet en JSON, sauf pour un 204 (réponse vide).
 */
function mockApi(code = 200) {
  const fakeFetch = vi.fn(async (_url: string, _init?: RequestInit) => {
    // Une nouvelle Response à chaque appel : son contenu ne se lit qu'une fois
    if (code === 204) {
      return new Response(null, { status: code })
    }
    return new Response(JSON.stringify(project), { status: code })
  })
  vi.stubGlobal('fetch', fakeFetch)
  return fakeFetch
}

// Remet le vrai fetch après chaque test
afterEach(() => vi.unstubAllGlobals())

it('appelle la bonne route pour chaque action', async () => {
  const fakeFetch = mockApi()

  await service.getAll()
  expect(fakeFetch).toHaveBeenLastCalledWith('http://test/api/projects', {
    credentials: 'include',
    cache: 'no-store',
  })

  await service.get(7)
  expect(fakeFetch).toHaveBeenLastCalledWith('http://test/api/projects/7', {
    credentials: 'include',
    cache: 'no-store',
  })

  await service.create(input)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('POST')

  await service.update(7, input)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('PUT')

  await service.delete(7)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('DELETE')
})

it('envoie le projet en JSON et renvoie la réponse', async () => {
  const fakeFetch = mockApi(201)

  const created = await service.create(input)

  expect(created).toEqual(project)
  expect(fakeFetch.mock.lastCall?.[1]?.body).toBe(JSON.stringify(input))
})

it('ne renvoie rien après une suppression', async () => {
  mockApi(204)
  expect(await service.delete(7)).toBeUndefined()
})

it('donne un message propre à chaque erreur', async () => {
  mockApi(409)
  await expect(service.update(7, input)).rejects.toThrow(PROJECT_NOT_ACTIVE)
  await expect(service.delete(7)).rejects.toThrow(PROJECT_HAS_TASKS)

  mockApi(404)
  await expect(service.get(7)).rejects.toThrow(PROJECT_NOT_FOUND)

  mockApi(400)
  await expect(service.create(input)).rejects.toThrow(PROJECT_INVALID)

  mockApi(500)
  await expect(service.getAll()).rejects.toThrow(PROJECTS_LOAD_FAILED)
})

it('seul un projet actif est modifiable', () => {
  expect(isModifiable({ ...project, status: 'ACTIVE' })).toBe(true)
  expect(isModifiable({ ...project, status: 'PAUSED' })).toBe(false)
  expect(isModifiable({ ...project, status: 'CLOSED' })).toBe(false)
  expect(isModifiable({ ...project, status: 'ARCHIVED' })).toBe(false)
})
