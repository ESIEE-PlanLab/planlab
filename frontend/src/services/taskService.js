import { sessionFetch } from './sessionFetch.ts'
import { API_URL } from '../config.ts'

/** Message affiché pour chaque code d'erreur de l'API des tâches. */
const ERRORS = {
  400: 'Vérifiez les champs de la tâche.',
  401: 'Session expirée. Reconnectez-vous.',
  403: 'Votre rôle ne permet pas cette action sur la tâche.',
  404: 'Tâche introuvable. Actualisez la liste.',
  409: 'Action impossible dans l’état actuel de la tâche ou du projet.',
}

async function request(path = '', method = 'GET', body) {
  let response
  try {
    response = await sessionFetch(API_URL + '/tasks' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Impossible de joindre PlanLab. Vérifiez que Docker est démarré.')
  }
  if (!response.ok) {
    throw new Error(ERRORS[response.status] || 'Erreur de l’API PlanLab (' + response.status + ').')
  }
  if (response.status !== 204) return response.json()
}

/**
 * Appels à l'API des tâches. Le backend ne renvoie que les tâches visibles par l'utilisateur :
 * toutes les tâches expérimentales, et les tâches de gestion de ses projets (CDCF 2.4).
 */
export const tasksApi = {
  list: () => request(),
  get: (id) => request('/' + id),
  create: (fields) => request('', 'POST', fields),
  update: (id, fields) => request('/' + id, 'PUT', fields),
  status: (id, status) => request('/' + id + '/status', 'PATCH', { status }),
  remove: (id) => request('/' + id, 'DELETE'),
  /** TE_5 : remplace les membres de l'équipe technique affectés (responsable technique). */
  assign: (id, userIds) => request('/' + id + '/assignees', 'PUT', { userIds }),
  /** T_4 : le technicien connecté cède sa place à un autre membre de l'équipe technique. */
  exchange: (id, toUserId) => request('/' + id + '/exchange', 'POST', { toUserId }),
}

/** Champs renvoyés par l'API ou ajoutés par l'interface, qui ne font pas partie de TaskRequest. */
const READ_ONLY = ['id', 'assigneeIds', 'projectName', 'canEdit', 'prerequisiteNames', 'equipment', 'staff']

export function saveTask(original, fields) {
  const sent = Object.fromEntries(Object.entries(fields).filter(([key]) => !READ_ONLY.includes(key)))
  if (original.id == null) return tasksApi.create(sent)
  if (Object.keys(sent).every((key) => key === 'status' || sent[key] === original[key])) {
    return original.status === sent.status ? original : tasksApi.status(original.id, sent.status)
  }
  return tasksApi.update(original.id, sent)
}
