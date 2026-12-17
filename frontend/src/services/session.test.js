import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { account, globalRole, navigation, passwordError, visitorOnly } from './session.js'
import { demoWorkspace } from './demo.js'
import { projectAccess } from './project/projectAccess.ts'
import { readSession, sessionFetch, storeSession } from './sessionFetch.ts'

/** sessionStorage en mémoire : Vitest tourne sans navigateur. */
function memoryStorage() {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  }
}
beforeEach(() => vi.stubGlobal('sessionStorage', memoryStorage()))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

it('ne donne aucun accès à un rôle inconnu ou désactivé', () => {
  expect(navigation('unknown')).toEqual([])
  expect(() => account({ role: 'admin', active: false })).toThrow('désactivé')
  expect(() => account({ id: 1, email: 'test@example.invalid', role: 'inconnu' })).toThrow('Profil')
})
it('déduit le rôle global des indicateurs du compte', () => {
  expect(globalRole({ admin: true, technical: true })).toBe('admin')
  expect(globalRole({ technical: true, techManager: true })).toBe('manager')
  expect(globalRole({ technical: true })).toBe('technician')
  expect(globalRole({})).toBe('researcher')
  expect(
    account({ id: 5, email: 'e@planlab.fr', firstName: 'Emma', lastName: 'Roux', admin: false }),
  ).toEqual({
    id: 5,
    email: 'e@planlab.fr',
    name: 'Emma Roux',
    firstName: 'Emma',
    lastName: 'Roux',
    role: 'researcher',
  })
})
it('restreint les onglets techniques', () => {
  for (const role of ['owner', 'technician', 'projectManager', 'collaborator', 'researcher'])
    expect(navigation(role)).toEqual(['planning', 'projects'])
  expect(navigation('manager')).toEqual(['planning', 'projects', 'availability', 'equipment'])
  expect(navigation('admin')).toEqual([
    'planning',
    'projects',
    'availability',
    'equipment',
    'accounts',
  ])
  expect(navigation('visitor')).toEqual([])
})
it('distingue un visiteur exclusif des comptes cumulant plusieurs rôles', () => {
  const shared = [{ role: 'VISITOR' }]
  expect(visitorOnly('visitor', [])).toBe(true)
  expect(visitorOnly('researcher', shared)).toBe(true)
  expect(visitorOnly('researcher', [...shared, { role: 'OWNER' }])).toBe(false)
  expect(visitorOnly('researcher', [])).toBe(false)
  for (const role of ['admin', 'manager', 'technician'])
    expect(visitorOnly(role, shared)).toBe(false)
})
it('applique les droits au projet de démonstration sans écrire sur le serveur', async () => {
  const source = { getAll: vi.fn(async () => []), create: vi.fn(), delete: vi.fn() }
  for (const role of [
    'visitor',
    'owner',
    'projectManager',
    'collaborator',
    'technician',
    'manager',
    'admin',
  ]) {
    const workspace = demoWorkspace(role, source)
    const [p] = await workspace.projects.getAll()
    const rights = projectAccess(p)
    expect(rights.management).toBe(role !== 'visitor')
    expect(rights.experimental).toBe(!['visitor', 'collaborator'].includes(role))
    if (role === 'visitor') expect(source.getAll).not.toHaveBeenCalled()
  }
  const local = demoWorkspace('owner', source)
  const p = await local.projects.create({ name: 'Test' })
  await local.projects.delete(p.id)
  expect(source.create).not.toHaveBeenCalled()
  expect(source.delete).not.toHaveBeenCalled()
})
it('demande confirmation et un nouveau mot de passe conforme', () => {
  const next = 'Test-Exemple2'
  expect(passwordError(next, next)).toBe('')
  expect(passwordError(next, 'différent')).toMatch(/correspondent/)
  expect(passwordError(next, next, next)).toMatch(/différent/)
  expect(passwordError('court', 'court')).toMatch(/10 caractères/)
})
it('envoie uniquement les identifiants et garde le compte pour les appels suivants', async () => {
  const { auth } = await import('./session.js')
  const user = { id: 1, email: 'test@example.invalid', firstName: 'Test', lastName: 'Technique' }
  const fetch = vi.fn(async () => Response.json({ ...user, technical: true, demo: true }))
  vi.stubGlobal('fetch', fetch)
  expect(await auth.login(user.email, 'test')).toEqual({
    ...user,
    name: 'Test Technique',
    role: 'technician',
  })
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/auth\/login$/),
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ email: user.email, password: 'test' }),
    }),
  )
  expect(readSession()).toEqual({ id: 1, role: 'technician', email: user.email })
  // Les appels suivants portent l'identifiant du compte (en-tête X-User-Id)
  await sessionFetch('/api/tasks')
  expect(new Headers(fetch.mock.lastCall[1].headers).get('X-User-Id')).toBe('1')
})
it('vérifie la session gardée et l’oublie si le compte n’existe plus', async () => {
  const { auth } = await import('./session.js')
  const fetch = vi.fn(async () => new Response(null, { status: 401 }))
  vi.stubGlobal('fetch', fetch)
  // Sans session gardée, aucun appel
  expect(await auth.current()).toBeNull()
  expect(fetch).not.toHaveBeenCalled()
  storeSession({ id: 9, role: 'admin' })
  expect(await auth.current()).toBeNull()
  expect(readSession()).toBeNull()
})
it('modifie le profil et le mot de passe avec les routes des comptes', async () => {
  const { auth } = await import('./session.js')
  storeSession({ id: 1, role: 'researcher', email: 'e@planlab.fr' })
  const fetch = vi.fn(async () =>
    Response.json({ id: 1, email: 'e@planlab.fr', firstName: 'Emma', lastName: 'Roux' }),
  )
  vi.stubGlobal('fetch', fetch)
  expect((await auth.profile(' Emma ', 'Roux')).name).toBe('Emma Roux')
  expect(fetch).toHaveBeenLastCalledWith(
    expect.stringMatching(/users\/me$/),
    expect.objectContaining({ method: 'PUT', body: '{"firstName":"Emma","lastName":"Roux"}' }),
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 204 })),
  )
  await auth.password('Ancien#2027', 'Nouveau#2027')
  expect(fetch).toBeDefined()
  vi.stubGlobal('fetch', async () => new Response(null, { status: 400 }))
  await expect(auth.password('Faux#2027', 'Nouveau#2027')).rejects.toThrow('actuel incorrect')
  await expect(auth.forgot('e@planlab.fr')).rejects.toThrow('indisponible')
})
it('garde les profils de démonstration quand la connexion est désactivée', async () => {
  vi.stubEnv('VITE_AUTH_ENABLED', 'false')
  const { auth, authEnabled } = await import('./session.js')
  expect(authEnabled).toBe(false)
  expect(await auth.current()).toBeNull()
  await expect(auth.login('a@b.fr', 'x')).rejects.toThrow('démonstration')
})
it('distingue une session absente, des identifiants invalides et un refus', async () => {
  const { auth } = await import('./session.js')
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  storeSession({ id: 1, role: 'admin' })
  expect(await auth.current()).toBeNull()
  await expect(auth.login('', '')).rejects.toThrow('incorrect')
  vi.stubGlobal('fetch', async () => new Response(null, { status: 403 }))
  await expect(auth.login('', '')).rejects.toThrow('administrateur')
})
it('signale une session expirée lors du chargement des données et l’oublie', async () => {
  const dispatchEvent = vi.fn()
  vi.stubGlobal('window', { dispatchEvent })
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  storeSession({ id: 1, role: 'admin' })
  await sessionFetch('/api/tasks')
  expect(dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'planlab:expired' }))
  expect(readSession()).toBeNull()
})
