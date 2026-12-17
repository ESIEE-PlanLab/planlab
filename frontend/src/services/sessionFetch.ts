/**
 * Session de démonstration côté navigateur.
 *
 * Le backend n'a pas encore de session ni de jeton : après la connexion, le frontend garde le compte
 * dans le sessionStorage (le temps de l'onglet) et envoie son identifiant dans l'en-tête X-User-Id
 * à chaque appel de l'API. Cet en-tête peut être falsifié : à remplacer par Spring Security.
 */

const STORAGE_KEY = 'planlab.session'
export const USER_HEADER = 'X-User-Id'

/** Compte gardé pendant la session : au minimum son id et son rôle global. */
export interface StoredSession {
  id: number
  role?: string
  email?: string
}

export function readSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as StoredSession) : null
  } catch {
    return null
  }
}

export function storeSession(session: StoredSession): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Stockage indisponible : il faudra se reconnecter après un rafraîchissement.
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Rien à faire.
  }
}

/** Vrai si l'utilisateur connecté est administrateur (il a tous les droits sur les projets). */
export function isAdminSession(): boolean {
  return readSession()?.role === 'admin'
}

/** En-têtes à ajouter aux appels de l'API, vides si personne n'est connecté. */
export function sessionHeaders(headers?: HeadersInit): Headers {
  const result = new Headers(headers)
  const session = readSession()
  if (session) result.set(USER_HEADER, String(session.id))
  return result
}

/** Appels de données uniquement, après ouverture de session. */
export async function sessionFetch(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: sessionHeaders(options?.headers),
    cache: 'no-store',
  })
  if (response.status === 401 && typeof window !== 'undefined') {
    clearSession()
    window.dispatchEvent(new Event('planlab:expired'))
  }
  return response
}
