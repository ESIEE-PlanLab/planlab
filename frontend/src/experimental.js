import dayjs from 'dayjs'
import { linkErrors } from './linkedTasks.js'
import { taskEnd, tasksOnDay } from './tasks.js'

export function hasWeekendTask(tasks, first, last) {
  return tasks.some((task) => {
    if (!task.scheduledDate || task.scheduledDate > last) return false
    const start = dayjs(task.scheduledDate < first ? first : task.scheduledDate)
    const weekend = start.add(start.day() === 0 ? 0 : 6 - start.day(), 'day').format('YYYY-MM-DD')
    return weekend <= last && weekend <= taskEnd(task)
  })
}

export function periodTasks(tasks, first, last, weekend) {
  return tasks
    .filter((task) => {
      if (!task.scheduledDate || task.scheduledDate > last) return false
      const start = dayjs(task.scheduledDate < first ? first : task.scheduledDate)
      const skip = weekend ? 0 : start.day() === 6 ? 2 : start.day() === 0 ? 1 : 0
      const visible = start.add(skip, 'day').format('YYYY-MM-DD')
      return visible <= last && visible <= taskEnd(task)
    })
    .sort(
      (a, b) =>
        a.scheduledDate.localeCompare(b.scheduledDate) || a.name.localeCompare(b.name, 'fr'),
    )
}

/**
 * Droits sur le planning expérimental (CDCF 2.4) : le responsable technique valide, refuse, déplace
 * et affecte (manage) ; il met aussi à jour l'avancement, comme les techniciens affectés (progress).
 * Les affectations viennent de l'API (assigneeIds) ou, en démonstration, des noms simulés (staff).
 */
export function permissions(profile, staff = [], assigneeIds = []) {
  const admin = profile?.role === 'admin'
  const manage = admin || profile?.role === 'manager'
  const assigned = staff.includes(profile?.name) || assigneeIds.includes(profile?.id)
  return {
    admin,
    manage,
    progress: manage || (profile?.role === 'technician' && assigned),
  }
}

export function requestedIn(task, meta, month) {
  if (task.scheduledDate) return task.scheduledDate.startsWith(month)
  return (
    (!meta.from || meta.from.slice(0, 7) <= month) && (!meta.to || meta.to.slice(0, 7) >= month)
  )
}

export const formatDay = (date) => dayjs(date).locale('fr').format('D MMM YYYY')
export const number = (value) =>
  value == null ? '—' : value.toLocaleString('fr', { maximumFractionDigits: 2 })

export function absent(absences, person, first, last = first) {
  return absences.some((a) => a.person === person && a.start <= last && a.end >= first)
}

// Les membres et absences simulés servent aux affectations, jamais à la capacité réelle.
export function loadInputs(details, availability) {
  return { details, people: availability?.people ?? [], absences: availability?.absences ?? [] }
}

export function dailyLoad(tasks, date, { people, absences, details }) {
  const capacity = people.length
    ? people.filter((name) => !absent(absences, name, date)).length
    : null
  let total = 0
  for (const task of tasksOnDay(tasks, date)) {
    if (task.status === 'ARCHIVED') continue
    const days = task.estimatedDurationDays
    if (days == null) return { total: null, capacity, excess: null }
    const fraction = Math.min(1, days - dayjs(date).diff(task.scheduledDate, 'day'))
    const staff = task.assigneeIds?.length || details[task.id]?.staff?.length || 0
    total += Math.max(staff, task.minStaff) * fraction
  }
  total = Math.round(total * 10000) / 10000
  return {
    total,
    capacity,
    excess: capacity == null ? null : Math.max(0, Math.round((total - capacity) * 10000) / 10000),
  }
}

export function impact(tasks, task, next, team) {
  const updated = tasks.map((t) => (t.id === task.id ? next : t))
  const dates = new Set()
  for (const t of [task, next]) {
    if (!t.scheduledDate) continue
    const end = taskEnd(t)
    for (
      let date = t.scheduledDate;
      date <= end;
      date = dayjs(date).add(1, 'day').format('YYYY-MM-DD')
    )
      dates.add(date)
  }
  return [...dates].sort().map((date) => ({
    date,
    before: dailyLoad(tasks, date, team),
    after: dailyLoad(updated, date, team),
  }))
}

export function related(tasks, details, id) {
  const ids = new Set([id])
  for (const current of ids) {
    const previous = details[current]?.previous
    if (previous) ids.add(previous)
    for (const task of tasks) if (details[task.id]?.previous === current) ids.add(task.id)
  }
  return tasks
    .filter((t) => ids.has(t.id))
    .sort((a, b) => (a.scheduledDate || '').localeCompare(b.scheduledDate || ''))
}

export function reportError(date, today = dayjs().format('YYYY-MM-DD')) {
  return date && date < today
    ? 'Impossible de reporter une tâche à une date passée. Choisissez aujourd’hui ou une date ultérieure.'
    : ''
}

export function proposedDate(scheduledDate, earliest, today = dayjs().format('YYYY-MM-DD')) {
  if (!scheduledDate) return earliest && earliest > today ? earliest : today
  const start = dayjs(scheduledDate)
  const days = start.day() === 5 ? 3 : start.day() === 6 ? 2 : 1
  const next = start.add(days, 'day').format('YYYY-MM-DD')
  return next < today ? today : next
}

export function conflicts(task, tasks, details) {
  const meta = details[task.id] || {}
  const warnings = []
  if (!task.scheduledDate) return warnings
  if ((meta.from && task.scheduledDate < meta.from) || (meta.to && task.scheduledDate > meta.to))
    warnings.push('Date de début hors de la fenêtre souhaitée.')
  for (const other of tasks) {
    if (!other.scheduledDate) continue
    if (other.id === meta.previous && taskEnd(other) >= task.scheduledDate)
      warnings.push('À prévoir après « ' + other.name + ' ».')
    if (details[other.id]?.previous === task.id && taskEnd(task) >= other.scheduledDate)
      warnings.push('À terminer avant « ' + other.name + ' ».')
  }
  return [...warnings, ...linkErrors(task, tasks)]
}

export function wouldCycle(details, id, previous) {
  const visited = new Set([id])
  while (previous) {
    if (visited.has(previous)) return true
    visited.add(previous)
    previous = details[previous]?.previous
  }
  return false
}
