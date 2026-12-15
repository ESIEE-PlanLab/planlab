import { it, expect } from 'vitest'
import { monthWeeks } from './month.js'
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
