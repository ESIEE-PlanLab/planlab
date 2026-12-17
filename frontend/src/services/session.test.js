import { afterEach, expect, it, vi } from 'vitest'
import { account, navigation, passwordError } from './session.js'
import { demoWorkspace } from './demo.js'
import { projectAccess } from './project/projectAccess.ts'
import { sessionFetch } from './sessionFetch.ts'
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
it('restreint les onglets techniques', () => {
  for (const role of ['owner', 'visitor', 'technician', 'projectManager', 'collaborator'])
    expect(navigation(role)).toEqual(['planning', 'projects'])
  for (const role of ['manager', 'admin']) expect(navigation(role)).toContain('availability')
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
it('envoie uniquement les identifiants et conserve le rôle renvoyé par le serveur', async () => {
  vi.stubEnv('VITE_AUTH_ENABLED', 'true')
  const { auth } = await import('./session.js')
  const user = { role: 'technician', id: 1, email: 'test@example.invalid', name: 'Test' }
  const fetch = vi.fn(async () => Response.json({ ...user, demo: true }))
  vi.stubGlobal('fetch', fetch)
  expect(await auth.login(user.email, 'test')).toEqual(user)
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/auth\/login$/),
    expect.objectContaining({
      credentials: 'include',
      body: JSON.stringify({ email: user.email, password: 'test' }),
    }),
  )
})
it('distingue une session absente, des identifiants invalides et un refus', async () => {
  vi.stubEnv('VITE_AUTH_ENABLED', 'true')
  const { auth } = await import('./session.js')
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  expect(await auth.current()).toBeNull()
  await expect(auth.login('', '')).rejects.toThrow('incorrect')
  vi.stubGlobal('fetch', async () => new Response(null, { status: 403 }))
  await expect(auth.login('', '')).rejects.toThrow('administrateur')
})
it('signale une session expirée lors du chargement des données', async () => {
  const dispatchEvent = vi.fn()
  vi.stubGlobal('window', { dispatchEvent })
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  await sessionFetch('/api/tasks')
  expect(dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'planlab:expired' }))
})
