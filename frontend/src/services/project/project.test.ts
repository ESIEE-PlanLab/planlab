import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  MEMBER_CONFLICT,
  PROJECT_DELETE_FORBIDDEN,
  PROJECT_FORBIDDEN,
  PROJECT_HAS_TASKS,
  PROJECT_INVALID,
  PROJECT_NAME_TAKEN,
  PROJECT_NOT_ACTIVE,
  PROJECT_NOT_FOUND,
  PROJECT_STATUS_CONFLICT,
  PROJECTS_LOAD_FAILED,
} from './project.constants.ts'
import { ProjectService } from './project.service.ts'
import { isModifiable, type Project, type ProjectInput } from './project.types.ts'
import { storeSession } from '../sessionFetch.ts'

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

/** sessionStorage en mémoire : Vitest tourne sans navigateur. */
function memoryStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

/**
 * Remplace fetch par une fausse API qui répond toujours avec le code `code`.
 * GET /projects renvoie la liste, GET /projects/mine le projet avec le rôle MANAGER ;
 * les autres routes renvoient le projet.
 */
function mockApi(code = 200) {
  const fakeFetch = vi.fn(async (url: string, init?: RequestInit) => {
    // Une nouvelle Response à chaque appel : son contenu ne se lit qu'une fois
    if (code === 204) {
      return new Response(null, { status: code })
    }
    if (url.endsWith('/projects/mine')) {
      return new Response(JSON.stringify([{ project, role: 'MANAGER' }]), { status: code })
    }
    if (url.endsWith('/projects') && !init?.method) {
      return new Response(JSON.stringify([project]), { status: code })
    }
    return new Response(JSON.stringify(project), { status: code })
  })
  vi.stubGlobal('fetch', fakeFetch)
  return fakeFetch
}

beforeEach(() => vi.stubGlobal('sessionStorage', memoryStorage()))
// Remet le vrai fetch après chaque test
afterEach(() => vi.unstubAllGlobals())

it('appelle la bonne route pour chaque action', async () => {
  const fakeFetch = mockApi()
  const urls = () => fakeFetch.mock.calls.map((call) => call[0])

  await service.getAll()
  expect(urls()).toEqual(['http://test/api/projects', 'http://test/api/projects/mine'])

  fakeFetch.mockClear()
  await service.get(7)
  expect(urls()).toEqual(['http://test/api/projects/7', 'http://test/api/projects/mine'])

  await service.create(input)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('POST')

  await service.update(7, input)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('PUT')

  await service.changeStatus(7, 'PAUSED')
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7/status')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('PATCH')
  expect(fakeFetch.mock.lastCall?.[1]?.body).toBe('{"status":"PAUSED"}')

  await service.delete(7)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('DELETE')
})

it('appelle les routes des membres', async () => {
  const fakeFetch = mockApi()

  await service.members(7)
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7/members')

  await service.addMember(7, 3, 'MANAGER')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('POST')
  expect(fakeFetch.mock.lastCall?.[1]?.body).toBe('{"userId":3,"role":"MANAGER"}')

  await service.changeMemberRole(7, 3, 'COLLABORATOR')
  expect(fakeFetch.mock.lastCall?.[0]).toBe('http://test/api/projects/7/members/3')
  expect(fakeFetch.mock.lastCall?.[1]?.method).toBe('PUT')

  mockApi(204)
  await expect(service.removeMember(7, 3)).resolves.toBeUndefined()
})

it('ajoute le rôle de l’utilisateur à chaque projet', async () => {
  mockApi()
  expect(await service.getAll()).toEqual([{ ...project, role: 'MANAGER' }])
  expect(await service.get(7)).toEqual({ ...project, role: 'MANAGER' })
})

it('envoie l’identifiant de l’utilisateur connecté et cache les réponses', async () => {
  const fakeFetch = mockApi()
  storeSession({ id: 4, role: 'researcher' })

  await service.get(7)

  const init = fakeFetch.mock.calls[0][1]
  expect(new Headers(init?.headers).get('X-User-Id')).toBe('4')
  expect(init?.cache).toBe('no-store')
})

it('envoie le projet en JSON et renvoie le projet créé, dont l’utilisateur est porteur', async () => {
  const fakeFetch = mockApi(201)

  const created = await service.create(input)

  expect(created).toEqual({ ...project, role: 'OWNER' })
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
  await expect(service.create(input)).rejects.toThrow(PROJECT_NAME_TAKEN)
  await expect(service.changeStatus(7, 'ACTIVE')).rejects.toThrow(PROJECT_STATUS_CONFLICT)
  await expect(service.addMember(7, 3)).rejects.toThrow(MEMBER_CONFLICT)

  mockApi(403)
  await expect(service.update(7, input)).rejects.toThrow(PROJECT_FORBIDDEN)
  await expect(service.delete(7)).rejects.toThrow(PROJECT_DELETE_FORBIDDEN)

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
