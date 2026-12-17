import { it, expect } from 'vitest'
import { monthConnections, monthRange, monthWeeks, weekBars } from './month.js'
it('garde un seul mois et propose le saut entre décembre et janvier dans les deux sens', () => {
  const tasks = [
    { id: 3, scheduledDate: '2026-12-07' },
    { id: 7, scheduledDate: '2027-01-04' },
  ]
  const links = [{ from: 3, to: 7, gap: 4, flexible: false }]
  for (const [month, forward, id] of [
    ['2026-12', true, 7],
    ['2027-01', false, 3],
  ]) {
    const range = monthRange(month + '-01')
    const jumps = monthConnections(tasks, links, new Set([3, 7]), range)
    expect(jumps).toMatchObject([{ forward, other: { id }, gap: 4 }])
    expect(
      weekBars(monthWeeks(range.first).flat(), month, tasks).map((b) => b.task.id),
    ).not.toContain(id)
  }
  expect(monthConnections(tasks, links, new Set([8]), monthRange('2026-12-01'))).toEqual([])
})

it('regroupe deux jours et réserve la ligne en cas de chevauchement', () => {
  const week = monthWeeks('2026-12-01')[2]
  const bars = weekBars(week, '2026-12', [
    { scheduledDate: '2026-12-16' },
    { scheduledDate: '2026-12-15', estimatedDurationDays: 2 },
    { scheduledDate: '2026-12-17', estimatedDurationDays: 0.5 },
  ])
  expect(bars[0].dates).toEqual(['2026-12-15', '2026-12-16'])
  expect(bars.map((b) => b.row)).toEqual([0, 1, 0])
})
it('signale les prolongements entre semaines et masque le week-end', () => {
  const tasks = [{ scheduledDate: '2026-12-19', estimatedDurationDays: 3 }]
  const weeks = monthWeeks('2026-12-01')
  expect(weekBars(weeks[2], '2026-12', tasks)[0]).toMatchObject({
    after: true,
    dates: ['2026-12-19', '2026-12-20'],
  })
  expect(weekBars(weeks[3], '2026-12', tasks)[0]).toMatchObject({
    before: true,
    dates: ['2026-12-21'],
  })
  expect(weekBars(weeks[2].slice(0, 5), '2026-12', tasks)).toEqual([])
})
it('affiche mars 2027 du lundi 1er au dimanche 4 avril', () => {
  const weeks = monthWeeks('2027-03-16')
  expect(weeks).toHaveLength(5)
  expect(weeks[0][0]).toBe('2027-03-01')
  expect(weeks[4][6]).toBe('2027-04-04')
})
it('affiche six semaines et masque les week-ends sans ligne vide', () => {
  expect(monthWeeks('2026-03-01')).toHaveLength(6)
  const weekdays = monthWeeks('2026-03-01', false)
  expect(weekdays).toHaveLength(5)
  expect(weekdays[0]).toHaveLength(5)
  expect(weekdays[0][0]).toBe('2026-03-02')
})

it('garde les deux barres dans le mois sans saut entre semaines', () => {
  const tasks = [
    { id: 1, scheduledDate: '2027-03-12' },
    { id: 2, scheduledDate: '2027-03-18' },
  ]
  const range = monthRange('2027-03-12')
  expect(monthConnections(tasks, [{ from: 1, to: 2, gap: 6 }], new Set([1, 2]), range)).toEqual([])
  expect(
    monthWeeks(range.first)
      .flatMap((week) => weekBars(week, null, tasks))
      .map((b) => b.task.id),
  ).toEqual([1, 2])
})
