import { it, expect } from 'vitest'
import { hasWeekendTask, periodTasks, proposedDate, reportError } from './experimental.js'

it('détecte seulement les week-ends occupés dans la période affichée', () => {
  const occupied = (...tasks) => hasWeekendTask(tasks, '2026-12-14', '2026-12-20')
  expect(occupied()).toBe(false)
  expect(occupied({ scheduledDate: '2026-12-18' }, { scheduledDate: '2026-12-26' })).toBe(false)
  expect(occupied({ scheduledDate: '2026-12-18', estimatedDurationDays: 2 })).toBe(true)
  expect(occupied({ scheduledDate: '2026-12-20' })).toBe(true)
  expect(occupied({ scheduledDate: '2026-12-12', estimatedDurationDays: 3 })).toBe(false)
  expect(occupied({ scheduledDate: null })).toBe(false)
})

it('ne propose jamais une date passée pour une ancienne intervention', () => {
  expect(proposedDate('2026-12-01', null, '2026-12-17')).toBe('2026-12-17')
  expect(proposedDate('2026-12-18', null, '2026-12-17')).toBe('2026-12-21')
})

it('refuse un report dans le passé et accepte le jour courant et les jours suivants', () => {
  expect(reportError('2026-12-31', '2027-01-01')).toBeTruthy()
  expect(reportError('2027-01-01', '2027-01-01')).toBe('')
  expect(reportError('2027-01-02', '2027-01-01')).toBe('')
})
it('récapitule chaque intervention visible une fois en respectant les limites et le week-end', () => {
  const entries = [
    { name: 'B', scheduledDate: '2026-12-19', estimatedDurationDays: 3 },
    { name: 'A', scheduledDate: '2026-11-30', estimatedDurationDays: 2 },
    { name: 'C', scheduledDate: '2026-12-20' },
    { name: 'D', scheduledDate: null },
  ]
  expect(periodTasks(entries, '2026-12-01', '2026-12-31', false).map((t) => t.name)).toEqual([
    'A',
    'B',
  ])
  expect(periodTasks(entries, '2026-12-14', '2026-12-20', true).map((t) => t.name)).toEqual([
    'B',
    'C',
  ])
  expect(periodTasks(entries, '2026-12-14', '2026-12-20', false)).toEqual([])
})
import { permissions, requestedIn } from './experimental.js'
it('garde la consultation par défaut et réserve les décisions aux responsables et administrateurs', () => {
  expect(permissions()).toEqual({ admin: false, manage: false, progress: false })
  // Le responsable technique met aussi à jour l'avancement des interventions (T_3)
  expect(permissions({ role: 'manager' })).toEqual({ admin: false, manage: true, progress: true })
  expect(permissions({ role: 'admin' })).toEqual({ admin: true, manage: true, progress: true })
})
it('limite les changements d’avancement aux interventions affectées au membre', () => {
  const user = { role: 'technician', name: 'A' }
  expect(permissions(user, ['B']).progress).toBe(false)
  expect(permissions(user, ['A'])).toEqual({ admin: false, manage: false, progress: true })
})
it('reconnaît les affectations enregistrées sur le serveur', () => {
  const user = { role: 'technician', name: 'Chloé Durand', id: 3 }
  expect(permissions(user, [], [4]).progress).toBe(false)
  expect(permissions(user, [], [3, 4]).progress).toBe(true)
})
it('retrouve la demande flottante dans les mois de sa fenêtre', () => {
  const meta = { from: '2027-03-30', to: '2027-04-04' }
  expect(requestedIn({}, meta, '2027-03')).toBe(true)
  expect(requestedIn({}, meta, '2027-04')).toBe(true)
  expect(requestedIn({}, meta, '2027-05')).toBe(false)
})
import { dailyLoad, impact, related, wouldCycle, conflicts, loadInputs } from './experimental.js'
const team = { people: ['A', 'B', 'C', 'D'], absences: [], details: { 2: { previous: 1 } } }
const task = {
  id: 1,
  scheduledDate: '2027-03-12',
  estimatedDurationDays: 1.5,
  minStaff: 2,
  name: 'A',
}
const other = { ...task, id: 2, minStaff: 3, name: 'B' }
it('ne déduit aucune capacité des affectations locales, même sur une tâche de 56 jours', () => {
  const long = { ...task, scheduledDate: '2026-12-16', estimatedDurationDays: 56 }
  const inputs = loadInputs({ 1: { staff: ['Alex'] } })
  expect(dailyLoad([long], '2027-01-13', inputs)).toEqual({
    total: 2,
    capacity: null,
    excess: null,
  })
  const changes = impact([task, other], task, { ...task, scheduledDate: '2027-03-15' }, inputs)
  expect(changes.every((c) => c.before.excess === null && c.after.excess === null)).toBe(true)
  expect(
    dailyLoad([long], '2027-01-13', loadInputs({}, { people: ['A'], absences: [] })).excess,
  ).toBe(1)
})
it('compte les techniciens affectés sur le serveur dans la charge', () => {
  const assigned = { ...task, assigneeIds: [1, 2, 3] }
  expect(dailyLoad([assigned], '2027-03-12', team).total).toBe(3)
})
it('conserve les fractions et calcule les absences sans doubler une personne', () => {
  expect(dailyLoad([task, other], '2027-03-13', team).total).toBe(2.5)
  expect(
    dailyLoad([task, other], '2027-03-12', {
      ...team,
      absences: [{ person: 'B', start: '2027-03-12', end: '2027-03-14' }],
    }),
  ).toEqual({ total: 5, capacity: 3, excess: 2 })
})
it('ne déduit aucune surcharge sans capacité ou durée', () => {
  expect(dailyLoad([task], task.scheduledDate, { ...team, people: [] }).excess).toBeNull()
  expect(
    dailyLoad([{ ...task, estimatedDurationDays: null }], task.scheduledDate, team).total,
  ).toBeNull()
})
it('simule toutes les journées du report sans modifier les tâches', () => {
  const changes = impact([task, other], task, { ...task, scheduledDate: '2027-03-15' }, team)
  expect(changes).toHaveLength(4)
  expect(changes[0].before.excess).toBe(1)
  expect(changes[0].after.excess).toBe(0)
  expect(changes.at(-1).after.total).toBe(1)
  expect(task.scheduledDate).toBe('2027-03-12')
})
it('détecte les cycles, les dépendances et les fenêtres incompatibles', () => {
  expect(wouldCycle(team.details, 1, 2)).toBe(true)
  expect(related([task, other], team.details, 2)).toHaveLength(2)
  expect(conflicts(other, [task, other], team.details)).toHaveLength(1)
  expect(conflicts({ ...other, scheduledDate: '2027-03-15' }, [task, other], team.details)).toEqual(
    [],
  )
  expect(conflicts(task, [task], { 1: { to: '2027-03-10' } })).toHaveLength(1)
})
