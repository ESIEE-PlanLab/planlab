import { it, expect } from 'vitest'
import { tasksOnDay, displayStatus, PLANNING_STATUSES, PLANNING_LEGEND } from './tasks.js'

it('respecte les libellés du CDCG sans modifier le statut API', () => {
  const task = { status: 'CREATED', experimental: true }
  expect(PLANNING_STATUSES[displayStatus(task)]).toBe('En attente')
  expect(PLANNING_STATUSES[displayStatus({ ...task, experimental: false })]).toBe('À faire')
  expect(task.status).toBe('CREATED')
  expect(Object.values(PLANNING_LEGEND)).toEqual(['En attente', 'Validée', 'Terminée', 'Surcharge'])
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
