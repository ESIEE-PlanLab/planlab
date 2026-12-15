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
it('signale un conflit', async () => {
  mockApi(409)
  await expect(tasksApi.status(3, 'DONE')).rejects.toThrow('modifiée')
})
