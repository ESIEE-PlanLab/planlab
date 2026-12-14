import dayjs from 'dayjs'

export const STATUSES = {
  A_FAIRE: 'À faire',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
}

export const TYPES = { GESTION: 'Gestion', EXPERIMENTALE: 'Expérimentale' }
export const COLORS = {
  A_FAIRE: '#8b460d',
  EN_COURS: '#315b88',
  TERMINEE: '#17685f',
}
export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(
  /\/+$/,
  '',
)

async function request(path, method = 'GET', body) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Impossible de joindre l’API PlanLab. Vérifiez que le serveur est démarré.')
  }
  if (!response.ok) throw new Error(`L’API PlanLab a répondu avec une erreur (${response.status}).`)
  return response.json()
}

export const api = {
  projects: () => request('/projects'),
  tasks: (id) => request(`/projects/${id}/taches`),
  createProject: (project) => request('/projects', 'POST', project),
  createTask: (id, task) => request(`/projects/${id}/taches`, 'POST', task),
  updateStatus: (id, statut) => request(`/taches/${id}`, 'PATCH', { statut }),
}

export function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return value ?? fallback
  } catch {
    return fallback
  }
}

export const demoKey = 'planlab:demo:v1'
export const slotKey = `planlab:slots:v1:${API_BASE}`

export function demoData() {
  const today = dayjs().locale('fr').startOf('week')
  const projects = [
    {
      id: 'p1',
      nom: 'Béton bas carbone',
      description:
        'Étude des formulations du béton à faible empreinte carbone et de leur résistance mécanique.',
    },
    {
      id: 'p2',
      nom: 'Durabilité des structures',
      description:
        'Caractérisation du vieillissement des matériaux et du comportement des structures.',
    },
    {
      id: 'p3',
      nom: 'Matériaux recyclés',
      description:
        'Essais de valorisation des granulats recyclés dans les matériaux de construction.',
    },
  ]
  const tasks = [
    {
      id: 't1',
      projectId: 'p1',
      nom: 'Fabrication des éprouvettes',
      type: 'EXPERIMENTALE',
      statut: 'TERMINEE',
    },
    {
      id: 't2',
      projectId: 'p1',
      nom: 'Essais de compression',
      type: 'EXPERIMENTALE',
      statut: 'EN_COURS',
    },
    {
      id: 't3',
      projectId: 'p2',
      nom: 'Montage du banc d’essai',
      type: 'EXPERIMENTALE',
      statut: 'A_FAIRE',
    },
    {
      id: 't4',
      projectId: 'p3',
      nom: 'Analyse granulométrique',
      type: 'EXPERIMENTALE',
      statut: 'EN_COURS',
    },
    {
      id: 't5',
      projectId: 'p2',
      nom: 'Contrôle métrologique',
      type: 'EXPERIMENTALE',
      statut: 'A_FAIRE',
    },
    {
      id: 't6',
      projectId: 'p1',
      nom: 'Préparer le rapport d’essai',
      type: 'GESTION',
      statut: 'A_FAIRE',
    },
    {
      id: 't7',
      projectId: 'p3',
      nom: 'Préparation des échantillons',
      type: 'EXPERIMENTALE',
      statut: 'A_FAIRE',
    },
  ]
  const dates = (start, end) => ({
    start: today.add(start, 'day').format('YYYY-MM-DD'),
    end: today.add(end, 'day').format('YYYY-MM-DD'),
  })
  const slots = [
    { id: 's1', taskId: 't1', ...dates(0, 1), people: ['Camille Martin'] },
    {
      id: 's2',
      taskId: 't2',
      ...dates(2, 3),
      people: ['Camille Martin', 'Hugo Petit'],
    },
    { id: 's3', taskId: 't3', ...dates(0, 1), people: ['Hugo Petit'] },
    { id: 's4', taskId: 't4', ...dates(1, 2), people: ['Sarah Laurent'] },
    { id: 's5', taskId: 't5', ...dates(3, 4), people: ['Thomas Bernard'] },
  ]
  return { projects, tasks, slots }
}
