import { API_URL } from '../config.ts'

export const roles = {
  owner: 'Porteur de projet',
  projectManager: 'Gestionnaire de projet',
  collaborator: 'Collaborateur',
  visitor: 'Visiteur',
  manager: 'Responsable technique',
  technician: 'Technicien',
  admin: 'Administrateur',
}

export function navigation(role) {
  if (!Object.hasOwn(roles, role)) return []
  const tabs = ['planning', 'projects']
  if (role === 'admin' || role === 'manager') tabs.push('availability', 'equipment', 'accounts')
  return tabs
}

export function account(data) {
  if (!data || data.active === false) throw Error('Compte désactivé. Contactez l’administrateur.')
  if (data.id == null || !data.email || !Object.hasOwn(roles, data.role))
    throw Error('Profil non reconnu. Contactez l’administrateur.')
  return { id: data.id, email: data.email, name: data.name || data.email, role: data.role }
}
export const authEnabled = !import.meta.env.DEV || import.meta.env.VITE_AUTH_ENABLED === 'true'

async function request(path, body, method = body ? 'POST' : 'GET') {
  if (!authEnabled)
    throw Error(
      'Connexion au serveur non configurée en développement. Utilisez un profil de démonstration.',
    )
  let response
  try {
    response = await fetch(API_URL + '/auth/' + path, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Error('Service de connexion indisponible. Réessayez plus tard.')
  }
  if (response.status === 401) {
    if ((path === 'me' && !body) || path === 'logout') return null
    if (path === 'login') throw Error('Adresse e-mail ou mot de passe incorrect.')
    if (path === 'password') throw Error('Mot de passe actuel incorrect ou session expirée.')
    throw Error('Session expirée. Reconnectez-vous.')
  }
  if (response.status === 403)
    throw Error('Compte désactivé ou accès refusé. Contactez l’administrateur.')
  if (!response.ok)
    throw Error(
      response.status === 400
        ? 'Vérifiez les informations saisies.'
        : 'Service de connexion indisponible.',
    )
  if (response.status === 204) return null
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Service de connexion indisponible.')
  return response.json()
}
export const auth = {
  current: async () => {
    if (!authEnabled) return null
    const data = await request('me')
    return data ? account(data) : null
  },
  login: async (email, password) => account(await request('login', { email, password })),
  logout: () => request('logout', {}),
  profile: async (name, email) => account(await request('me', { name, email }, 'PATCH')),
  password: (currentPassword, password) => request('password', { currentPassword, password }),
  forgot: (email) => request('forgot-password', { email }),
  reset: (token, password) => request('reset-password', { token, password }),
}
export function passwordError(password, confirm, current) {
  if (current && current === password) return 'Choisissez un mot de passe différent de l’actuel.'
  if (
    password.length < 10 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^\w\s]|_/.test(password)
  )
    return 'Utilisez au moins 10 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial.'
  return password === confirm ? '' : 'Les mots de passe ne correspondent pas.'
}
