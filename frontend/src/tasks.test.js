import { it, expect } from 'vitest'
import {
  tasksOnDay,
  displayStatus,
  reschedule,
  STATUSES,
  PLANNING_STATUSES,
  PLANNING_LEGEND,
} from './tasks.js'

it('affiche les bons libellés sans modifier le statut API', () => {
  const task = { status: 'CREATED', experimental: true }
  expect(PLANNING_STATUSES[displayStatus(task)]).toBe('En attente')
  expect(PLANNING_STATUSES[displayStatus({ ...task, experimental: false })]).toBe('À faire')
  expect(task.status).toBe('CREATED')
  expect(Object.values(PLANNING_LEGEND)).toEqual([
    'À faire',
    'En attente',
    'Validée',
    'Terminée',
    'Surcharge',
  ])
})

it('a un libellé pour chaque statut du backend', () => {
  expect(Object.keys(STATUSES)).toEqual([
    'CREATED',
    'VALIDATED',
    'REFUSED',
    'IN_PROGRESS',
    'DONE',
    'CANCELLED',
    'ARCHIVED',
  ])
  for (const status of Object.keys(STATUSES))
    for (const experimental of [true, false])
      expect(PLANNING_STATUSES[displayStatus({ status, experimental })]).toBeTruthy()
  expect(displayStatus({ status: 'IN_PROGRESS' })).toBe('RUNNING')
  expect(PLANNING_STATUSES.RUNNING).toBe('En cours')
})

it('n’envoie pas les champs en lecture seule lors d’un déplacement', () => {
  const task = { id: 4, assigneeIds: [1], scheduledDate: '2027-03-12', estimatedDurationDays: 1 }
  const fields = reschedule(task, '2027-03-15', null, true)
  expect(fields).not.toHaveProperty('id')
  expect(fields).not.toHaveProperty('assigneeIds')
  expect(fields.scheduledDate).toBe('2027-03-15')
})

const done = { id: 1, scheduledDate: '2026-12-31', estimatedDurationDays: 1.5, status: 'DONE' }
const other = { id: 2, scheduledDate: '2027-01-01', estimatedDurationDays: null }
const tasks = [done, other, { id: 3, scheduledDate: null }]
it('inclut les tâches terminées et celles commencées le mois précédent', () => {
  expect(tasksOnDay(tasks, '2026-12-31')).toEqual([done])
  expect(tasksOnDay(tasks, '2027-01-01')).toEqual([done, other])
})
it('exclut les tâches non planifiées et celles hors période', () => {
  expect(tasksOnDay(tasks, '2027-01-02')).toEqual([])
  expect(tasksOnDay(tasks, '2026-12-30')).toEqual([])
})
