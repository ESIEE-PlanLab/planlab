import { afterEach, expect, it, vi } from 'vitest'
import { tasksApi, saveTask } from './taskService.js'
import { taskEnd, reschedule } from '../tasks.js'
const task = {
  id: 3,
  name: 'Essai',
  status: 'CREATED',
  scheduledDate: '2026-03-28',
  estimatedDurationDays: 1.5,
  experimental: true,
  minStaff: 2,
  description: null,
}
afterEach(() => vi.unstubAllGlobals())
function mockApi(status = 200) {
  const fn = vi
    .fn()
    .mockResolvedValue(new Response(status === 204 ? null : JSON.stringify(task), { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}
it('charge les tâches sans dépendre des projets', async () => {
  const fetch = mockApi()
  await tasksApi.list()
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/tasks$/),
    expect.objectContaining({ method: 'GET' }),
  )
})
it('conserve les fractions au déplacement et tous les champs du PUT', async () => {
  const fetch = mockApi()
  expect(taskEnd(task)).toBe('2026-03-29')
  const fields = reschedule(task, '2026-04-04', '2026-04-05', true)
  expect({ ...fields, id: 3 }).toEqual({ ...task, scheduledDate: '2026-04-04' })
  await saveTask(task, fields)
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/tasks\/3$/),
    expect.objectContaining({ method: 'PUT', body: JSON.stringify(fields) }),
  )
})
it('calcule les jours inclusifs même au changement d’heure', () => {
  expect(reschedule(task, '2026-03-28', '2026-03-30', false).estimatedDurationDays).toBe(3)
  expect(taskEnd({ ...task, estimatedDurationDays: null })).toBe(task.scheduledDate)
})
it('modifie uniquement le statut', async () => {
  const fetch = mockApi()
  await saveTask(task, { status: 'DONE' })
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/tasks\/3\/status$/),
    expect.objectContaining({ method: 'PATCH', body: '{"status":"DONE"}' }),
  )
})
it('crée une tâche', async () => {
  const fetch = mockApi(201)
  await saveTask({}, { name: 'Test' })
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/tasks$/),
    expect.objectContaining({ method: 'POST' }),
  )
})
it('accepte une suppression sans contenu', async () => {
  mockApi(204)
  await expect(tasksApi.remove(3)).resolves.toBeUndefined()
})
it('signale un conflit et un refus', async () => {
  mockApi(409)
  await expect(tasksApi.status(3, 'DONE')).rejects.toThrow('état actuel')
  mockApi(403)
  await expect(tasksApi.status(3, 'VALIDATED')).rejects.toThrow('rôle')
})
it('n’envoie pas les champs calculés par l’API ou l’interface', async () => {
  const fetch = mockApi()
  const original = { ...task, assigneeIds: [1], projectName: 'Béton', canEdit: true }
  await saveTask(original, { ...original, scheduledDate: '2026-04-01' })
  const sent = JSON.parse(fetch.mock.lastCall[1].body)
  expect(sent).not.toHaveProperty('assigneeIds')
  expect(sent).not.toHaveProperty('projectName')
  expect(sent).not.toHaveProperty('canEdit')
  expect(sent.scheduledDate).toBe('2026-04-01')
})
it('affecte les techniciens et échange une intervention', async () => {
  const fetch = mockApi()
  await tasksApi.assign(3, [1, 2])
  expect(fetch).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tasks\/3\/assignees$/),
    expect.objectContaining({ method: 'PUT', body: '{"userIds":[1,2]}' }),
  )
  const second = mockApi()
  await tasksApi.exchange(3, 4)
  expect(second).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tasks\/3\/exchange$/),
    expect.objectContaining({ method: 'POST', body: '{"toUserId":4}' }),
  )
})
