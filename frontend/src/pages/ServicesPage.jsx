import { sessionFetch } from '../services/sessionFetch.ts'
import React, { useEffect, useState } from 'react'
import { useTeam } from '../components/Team.jsx'
import { TeamDialogs } from '../components/TeamDialogs.jsx'
import { useSession } from '../components/Session.jsx'
import { roles, navigation, globalRole, fullName } from '../services/session.js'
import { API_URL } from '../config.ts'

export const serviceLabels = {
  availability: 'Disponibilités',
  equipment: 'Équipements',
  accounts: 'Comptes',
}

/**
 * Route de l'API pour chaque page. Les disponibilités (IU_9) et les équipements (E_1, E_2)
 * n'existent pas encore dans le backend.
 */
const endpoints = {
  accounts: '/users',
}

/** Ligne du tableau des comptes à partir d'un UserResponse du backend. */
function accountRow(user) {
  return {
    id: user.id,
    name: fullName(user) || user.email,
    email: user.email,
    role: globalRole(user),
    active: user.active,
  }
}

export function ServicesPage({ page }) {
  const { user } = useSession()
  const team = useTeam()
  const allowed = navigation(user.role).includes(page) && Object.hasOwn(serviceLabels, page)
  const endpoint = endpoints[page]
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!allowed || user.demo || !endpoint) return
    const controller = new AbortController()
    setError('')
    sessionFetch(API_URL + endpoint, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json()
      })
      .then((items) => {
        if (!Array.isArray(items)) throw Error()
        setRows(page === 'accounts' ? items.map(accountRow) : items)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Impossible de charger cette liste.')
      })
    return () => controller.abort()
  }, [allowed, user.demo, page, endpoint, retry])
  if (!allowed) return null
  const accounts = page === 'accounts'
  const availability = page === 'availability'
  const missing = !user.demo && !endpoint
  const data = !user.demo
    ? rows
    : accounts
      ? Object.entries(roles).map(([role, label]) => ({
          name: role === 'technician' ? 'Alex' : label,
          role,
          active: true,
        }))
      : availability
        ? team.data.people.map((name) => ({
            name,
            status:
              team.data.absences
                .filter((a) => a.person === name)
                .map((a) => a.start + ' → ' + a.end)
                .join(', ') || 'Aucune absence déclarée',
          }))
        : [
            ...new Set(
              Object.values(team.data.details)
                .map((m) => m.equipment)
                .filter(Boolean),
            ),
          ].map((name) => ({ name, status: 'Utilisé dans le planning' }))
  return (
    <section className="panel">
      <div className="panel-heading">
        <h1>{serviceLabels[page]}</h1>
        {availability && user.demo && (
          <div className="project-actions">
            <button className="button" onClick={() => team.open('team')}>
              Gérer l’équipe
            </button>
            <button className="button primary" onClick={() => team.open('absence')}>
              Déclarer une absence
            </button>
          </div>
        )}
      </div>
      {missing ? (
        <p className="empty">Cette liste n’est pas encore disponible dans l’API.</p>
      ) : error ? (
        <p role="alert" className="empty">
          {error}{' '}
          <button className="button" onClick={() => setRetry(retry + 1)}>
            Réessayer
          </button>
        </p>
      ) : !data ? (
        <p role="status" className="loading">
          Chargement…
        </p>
      ) : !data.length ? (
        <p className="empty">
          {availability ? 'Aucun membre enregistré.' : 'Aucun élément disponible.'}
        </p>
      ) : (
        <div className="table-scroll">
          <table className="task-table">
            <thead>
              <tr>
                <th>{availability ? 'Technicien' : 'Nom'}</th>
                {accounts && <th>Adresse e-mail</th>}
                {accounts && <th>Profil</th>}
                <th>{availability ? 'Absences' : 'État'}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.id ?? row.name}>
                  <td>{row.name}</td>
                  {accounts && <td>{row.email ?? '—'}</td>}
                  {accounts && <td>{roles[row.role] ?? 'Non renseigné'}</td>}
                  <td>{accounts ? (row.active ? 'Actif' : 'Désactivé') : row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {availability && <TeamDialogs />}
    </section>
  )
}
