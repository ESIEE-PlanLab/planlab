import dayjs from 'dayjs'
export const STATUSES = {
  CREATED: 'En attente',
  VALIDATED: 'Validée',
  DONE: 'Terminée',
  ARCHIVED: 'Archivée',
}
// Une tâche de gestion ne passe pas par la validation expérimentale.
export function displayStatus(task) {
  return task.status === 'CREATED' && !task.experimental ? 'TODO' : task.status
}
export const PLANNING_STATUSES = {
  ...STATUSES,
  TODO: 'À faire',
  RUNNING: 'En cours',
  REFUSED: 'Refusée',
}
export const PLANNING_LEGEND = {
  CREATED: STATUSES.CREATED,
  VALIDATED: STATUSES.VALIDATED,
  DONE: STATUSES.DONE,
  OVERLOAD: 'Surcharge',
}
export const taskType = (task) => (task.experimental ? 'Expérimentale' : 'Gestion')

// La grille est journalière. Conserver la durée exacte lors d’un déplacement.
export function taskEnd(task) {
  return dayjs(task.scheduledDate)
    .add(Math.ceil(task.estimatedDurationDays ?? 1) - 1, 'day')
    .format('YYYY-MM-DD')
}
export function tasksOnDay(tasks, date) {
  return tasks.filter(
    (task) => task.scheduledDate && task.scheduledDate <= date && date <= taskEnd(task),
  )
}
export function reschedule(task, start, end, moving) {
  const { id, ...fields } = task
  return {
    ...fields,
    scheduledDate: start,
    estimatedDurationDays: moving ? task.estimatedDurationDays : dayjs(end).diff(start, 'day') + 1,
  }
}
