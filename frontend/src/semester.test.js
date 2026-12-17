import { it, expect } from 'vitest'
import { semesterWeeks, mondayOf } from './semester.js'
const range = (tasks = [], weekend = true) =>
  semesterWeeks('2026-07-01', '2026-12-31', tasks, weekend)
it('identifie la semaine courante du lundi au dimanche', () => {
  expect(mondayOf('2026-12-15')).toBe('2026-12-14')
  expect(mondayOf('2026-12-20')).toBe('2026-12-14')
  expect(range().find((w) => w.start === '2026-12-14').number).toBe(51)
})
it('affiche chaque semaine une fois, même en limite de semestre', () => {
  const weeks = range()
  expect(weeks).toHaveLength(27)
  expect(new Set(weeks.map((w) => w.start)).size).toBe(27)
  expect(weeks[0].month).toBe('2026-07')
  expect(weeks.at(-1).number).toBe(53)
  expect(weeks.find((w) => w.start === '2026-08-31').month).toBe('2026-09')
})
it('inclut les tâches à cheval sur deux semaines et ignore les tâches sans date', () => {
  const task = { name: 'Essai', scheduledDate: '2026-12-18', estimatedDurationDays: 4 }
  expect(
    range([task, { scheduledDate: null }])
      .filter((w) => w.tasks.length)
      .map((w) => w.tasks),
  ).toEqual([[task], [task]])
})
it('respecte le week-end masqué et les limites de l’année', () => {
  const tasks = [{ name: 'Essai', scheduledDate: '2027-01-02' }]
  expect(range(tasks).at(-1).tasks).toEqual(tasks)
  expect(range(tasks, false).at(-1).tasks).toEqual([])
})
