import dayjs from 'dayjs'

/** Libellé de chaque statut renvoyé par l'API (Task.Status côté backend). */
export const STATUSES = {
  CREATED: 'En attente',
  VALIDATED: 'Validée',
  REFUSED: 'Refusée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
  ARCHIVED: 'Archivée',
}

/**
 * Statut affiché : une tâche de gestion ne passe pas par la validation expérimentale, donc CREATED
 * s'affiche « À faire » ; IN_PROGRESS s'affiche RUNNING, comme l'état calculé par l'équipe technique.
 */
export function displayStatus(task) {
  if (task.status === 'IN_PROGRESS') return 'RUNNING'
  return task.status === 'CREATED' && !task.experimental ? 'TODO' : task.status
}

/** Valeurs possibles de displayStatus, dans l'ordre du filtre « État ». */
export const PLANNING_STATUSES = {
  TODO: 'À faire',
  CREATED: STATUSES.CREATED,
  VALIDATED: STATUSES.VALIDATED,
  RUNNING: STATUSES.IN_PROGRESS,
  DONE: STATUSES.DONE,
  REFUSED: STATUSES.REFUSED,
  CANCELLED: STATUSES.CANCELLED,
  ARCHIVED: STATUSES.ARCHIVED,
}

/** Statuts qu'un membre du projet donne à une tâche de gestion (TG_4). */
export const MANAGEMENT_STATUSES = ['CREATED', 'IN_PROGRESS', 'DONE']

/** Statuts que le responsable technique donne à une tâche expérimentale (TE_3). */
export const DECISION_STATUSES = ['VALIDATED', 'REFUSED']

/** Statuts qu'un technicien affecté donne à une intervention validée (T_3). */
export const INTERVENTION_STATUSES = ['VALIDATED', 'IN_PROGRESS', 'DONE']

export const PLANNING_LEGEND = {
  TODO: PLANNING_STATUSES.TODO,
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
  // id et assigneeIds sont renvoyés par l'API mais ne s'envoient pas dans une modification
  const { id, assigneeIds, ...fields } = task
  return {
    ...fields,
    scheduledDate: start,
    estimatedDurationDays: moving ? task.estimatedDurationDays : dayjs(end).diff(start, 'day') + 1,
  }
}
