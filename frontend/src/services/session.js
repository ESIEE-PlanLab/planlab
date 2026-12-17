import { API_URL } from '../config.ts'
import { clearSession, readSession, sessionHeaders, storeSession } from './sessionFetch.ts'

/**
 * Profils affichés dans l'application. Les rôles globaux viennent du compte (administrateur,
 * responsable technique, technicien) ; les autres comptes sont des membres du laboratoire, dont le
 * rôle dépend du projet (porteur, gestionnaire, collaborateur, visiteur : voir projectAccess.ts).
 * Les rôles de projet restent ici pour les profils de démonstration.
 */
export const roles = {
  owner: 'Porteur de projet',
  projectManager: 'Gestionnaire de projet',
  collaborator: 'Collaborateur',
  visitor: 'Visiteur',
  researcher: 'Membre du laboratoire',
  manager: 'Responsable technique',
  technician: 'Technicien',
  admin: 'Administrateur',
}

export function navigation(role) {
  if (!Object.hasOwn(roles, role) || role === 'visitor') return []
  const tabs = ['planning', 'projects']
  if (role === 'admin' || role === 'manager') tabs.push('availability', 'equipment')
  if (role === 'admin') tabs.push('accounts')
  return tabs
}

export function visitorOnly(role, memberships) {
  return (
    role === 'visitor' ||
    (role === 'researcher' &&
      memberships.length > 0 &&
      memberships.every((entry) => entry.role === 'VISITOR'))
  )
}

/** Rôle global d'un compte renvoyé par l'API (CurrentUser ou UserResponse côté backend). */
export function globalRole(user) {
  if (user.admin) return 'admin'
  if (user.techManager) return 'manager'
  if (user.technical) return 'technician'
  return 'researcher'
}

export function fullName(user) {
  return [user.firstName, user.lastName].filter(Boolean).join(' ')
}

export function account(data) {
  if (!data || data.active === false) throw Error('Compte désactivé. Contactez l’administrateur.')
  const role = data.role ?? globalRole(data)
  if (data.id == null || !data.email || !Object.hasOwn(roles, role))
    throw Error('Profil non reconnu. Contactez l’administrateur.')
  return {
    id: data.id,
    email: data.email,
    name: data.name || fullName(data) || data.email,
    firstName: data.firstName ?? '',
    lastName: data.lastName ?? '',
    role,
  }
}

/** Garde le compte connecté pour les appels suivants (en-tête X-User-Id). */
function remember(user) {
  storeSession({ id: user.id, role: user.role, email: user.email })
  return user
}

// Le backend gère maintenant les comptes : la connexion est active par défaut.
// VITE_AUTH_ENABLED=false garde les profils de démonstration, sans appel authentifié à l'API.
export const authEnabled = import.meta.env.VITE_AUTH_ENABLED !== 'false'

const PASSWORD_PATH = '/users/me/password'

async function request(path, body, method = body ? 'POST' : 'GET') {
  if (!authEnabled)
    throw Error(
      'Connexion au serveur désactivée (VITE_AUTH_ENABLED=false). Utilisez un profil de démonstration.',
    )
  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      cache: 'no-store',
      headers: sessionHeaders(body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Error('Service de connexion indisponible. Réessayez plus tard.')
  }
  if (response.status === 401) {
    if (path === '/auth/me' || path === '/auth/logout') return null
    if (path === '/auth/login') throw Error('Adresse e-mail ou mot de passe incorrect.')
    clearSession()
    throw Error('Session expirée. Reconnectez-vous.')
  }
  if (response.status === 403)
    throw Error('Compte désactivé ou accès refusé. Contactez l’administrateur.')
  if (!response.ok)
    throw Error(
      response.status === 400
        ? path === PASSWORD_PATH
          ? 'Mot de passe actuel incorrect ou nouveau mot de passe non conforme.'
          : 'Vérifiez les informations saisies.'
        : 'Service de connexion indisponible.',
    )
  if (response.status === 204) return null
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Service de connexion indisponible.')
  return response.json()
}

export const auth = {
  /** Compte de la session en cours, ou null s'il n'y en a pas ou s'il n'existe plus. */
  current: async () => {
    if (!authEnabled || !readSession()) return null
    const data = await request('/auth/me')
    if (!data) {
      clearSession()
      return null
    }
    return remember(account(data))
  },
  login: async (email, password) =>
    remember(account(await request('/auth/login', { email: email.trim(), password }))),
  logout: async () => {
    try {
      await request('/auth/logout', {})
    } finally {
      clearSession()
    }
    return null
  },
  /** IU_6 : seuls le prénom et le nom sont modifiables, pas l'adresse e-mail. */
  profile: async (firstName, lastName) => {
    if (!firstName.trim() || !lastName.trim()) throw Error('Renseignez le prénom et le nom.')
    const data = await request(
      '/users/me',
      { firstName: firstName.trim(), lastName: lastName.trim() },
      'PUT',
    )
    return remember(account(data))
  },
  /** IU_7 : la confirmation est vérifiée avant l'appel par passwordError. */
  password: (currentPassword, password) =>
    request(
      PASSWORD_PATH,
      { currentPassword, newPassword: password, confirmation: password },
      'PUT',
    ),
  // IU_11 n'existe pas encore dans le backend.
  forgot: async () => {
    throw Error('Récupération du mot de passe indisponible. Contactez l’administrateur.')
  },
  reset: async () => {
    throw Error('Récupération du mot de passe indisponible. Contactez l’administrateur.')
  },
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
