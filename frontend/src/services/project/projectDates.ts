import dayjs from 'dayjs'
import type { Project } from './project.types.ts'

export function durationInDays(start: string, duration: number, months: boolean) {
  if (!Number.isFinite(duration) || duration <= 0) return null
  if (!months) return duration
  if (!start || !Number.isInteger(duration)) return null
  const first = dayjs(start)
  const days = first.add(duration, 'month').diff(first, 'day')
  return days > 0 ? days : null
}
const key = (p: Project) => 'planlab.project.dates.' + p.id
export type ProjectDates = { latest: string; deadline: string; months: string }
export function saveDates(project: Project, dates: ProjectDates) {
  localStorage.setItem(
    key(project),
    JSON.stringify({ ...dates, start: project.startedDate, name: project.name }),
  )
}
export function readDates(project: Project): ProjectDates | null {
  try {
    const data = JSON.parse(localStorage.getItem(key(project)) || 'null')
    return data?.start === project.startedDate && data?.name === project.name ? data : null
  } catch {
    return null
  }
}
