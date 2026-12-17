import { sessionFetch } from './sessionFetch.ts'
const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

async function request(path = '', method = 'GET', body) {
  let response
  try {
    response = await sessionFetch(base + '/tasks' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Impossible de joindre PlanLab. Vérifiez que Docker est démarré.')
  }
  if (!response.ok) {
    const errors = {
      400: 'Vérifiez les champs de la tâche.',
      404: 'Tâche introuvable. Actualisez la liste.',
      409: 'Cette tâche ne peut plus être modifiée.',
    }
    throw new Error(errors[response.status] || 'Erreur de l’API PlanLab (' + response.status + ').')
  }
  if (response.status !== 204) return response.json()
}

export const tasksApi = {
  list: () => request(),
  create: (fields) => request('', 'POST', fields),
  update: (id, fields) => request('/' + id, 'PUT', fields),
  status: (id, status) => request('/' + id + '/status', 'PATCH', { status }),
  remove: (id) => request('/' + id, 'DELETE'),
}

export function saveTask(original, fields) {
  if (original.id == null) return tasksApi.create(fields)
  if (Object.keys(fields).every((key) => key === 'status' || fields[key] === original[key])) {
    return original.status === fields.status
      ? original
      : tasksApi.status(original.id, fields.status)
  }
  return tasksApi.update(original.id, fields)
}
