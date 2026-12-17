import { sessionFetch } from './sessionFetch.ts'
import { API_URL } from '../config.ts'
import { fullName } from './session.js'

/** GET /users : les comptes actifs (tous les comptes pour un administrateur). */
export async function listUsers() {
  const response = await sessionFetch(API_URL + '/users')
  if (!response.ok) throw Error('Impossible de charger les comptes.')
  return response.json()
}

/** Membres actifs de l'équipe technique, avec leur nom affiché : [{ id, name }]. */
export async function listTechnicians() {
  const users = await listUsers()
  return users
    .filter((user) => user.technical && user.active !== false)
    .map((user) => ({ id: user.id, name: fullName(user) || user.email }))
}
