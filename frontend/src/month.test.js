import { it, expect } from 'vitest'
import { monthWeeks, weekBars } from './month.js'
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
