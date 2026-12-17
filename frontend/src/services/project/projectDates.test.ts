import { it, expect } from 'vitest'
import { durationInDays } from './projectDates.ts'
it('convertit les mois calendaires en jours depuis la date de départ', () => {
  expect(durationInDays('2027-03-01', 3, true)).toBe(92)
  expect(durationInDays('2028-02-01', 1, true)).toBe(29)
  expect(durationInDays('2027-03-01', 1.5, false)).toBe(1.5)
})
it('refuse les durées invalides et les fractions de mois', () => {
  expect(durationInDays('', 1, true)).toBeNull()
  expect(durationInDays('2027-03-01', 0, false)).toBeNull()
  expect(durationInDays('2027-03-01', 1.5, true)).toBeNull()
})
