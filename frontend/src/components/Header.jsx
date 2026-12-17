import React, { useEffect, useRef, useState } from 'react'
import { useSession, AccountMenu } from './Session.jsx'
import { navigation } from '../services/session.js'
import { serviceLabels } from '../pages/ServicesPage.jsx'
import { Bell } from 'lucide-react'
import { Dialog } from './Dialog.jsx'
import { useTeam } from './Team.jsx'
import { formatDay } from '../experimental.js'
import logo from '../assets/emgcu.png'

function Brand() {
  return (
    <span className="brand">
      <img className="brand-logo" src={logo} alt="Université Gustave Eiffel" />
      PlanLab
    </span>
  )
}

export function VisitorHeader({ project }) {
  return (
    <header className="topbar">
      <div className="top-inner">
        <Brand />
        <strong className="shared-project">{project?.name}</strong>
        <span className="read-only-badge">Lecture seule</span>
      </div>
    </header>
  )
}

export function Header({ page, onNavigate, experimental, onChange }) {
  const team = useTeam()
  const { user } = useSession()
  const [showNotifications, setShowNotifications] = useState(false)
  const events = team.manage ? team.data.events : []
  const alerts = team.manage
    ? team.active.filter((t) => team.state(t) === 'CREATED' || team.late(t))
    : []
  const count = events.length + alerts.length
  const known = useRef(null)
  useEffect(() => {
    const pending = alerts.filter((t) => team.state(t) === 'CREATED')
    if (known.current && team.manage) {
      const received = pending.filter((t) => !known.current.has(t.id))
      if (received.length)
        team.notify(
          received.length === 1
            ? 'Nouvelle demande · ' + received[0].name
            : received.length + ' nouvelles demandes expérimentales',
        )
    }
    known.current = team.manage ? new Set(pending.map((t) => t.id)) : null
  }, [team, alerts])
  function navigate(next, task) {
    if (task || next !== experimental) team.close()
    setShowNotifications(false)
    onChange(next, task)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header className="topbar">
        <div className="top-inner">
          <Brand />
          <nav aria-label="Navigation principale">
            <button
              aria-current={page === 'planning' && !experimental ? 'page' : undefined}
              onClick={() => navigate(false)}
            >
              Planning personnel
            </button>
            <button
              aria-current={page === 'planning' && experimental ? 'page' : undefined}
              onClick={() => navigate(true)}
            >
              Planning expérimental
            </button>
            <button
              aria-current={page === 'projects' ? 'page' : undefined}
              onClick={() => {
                team.close()
                setShowNotifications(false)
                onNavigate('projects')
              }}
            >
              Projets
            </button>
            {navigation(user.role)
              .filter((key) => serviceLabels[key])
              .map((key) => (
                <button
                  key={key}
                  aria-current={page === key ? 'page' : undefined}
                  onClick={() => {
                    team.close()
                    setShowNotifications(false)
                    onNavigate(key)
                  }}
                >
                  {serviceLabels[key]}
                </button>
              ))}
          </nav>
          <div className="account-tools">
            <button
              className="notifications-bell"
              title="Notifications"
              aria-label="Notifications"
              aria-haspopup="dialog"
              onClick={() => setShowNotifications(true)}
            >
              <Bell size={20} aria-hidden="true" />
              <span aria-live="polite" aria-atomic="true" hidden={!count}>
                {count || ''}
              </span>
            </button>
            <AccountMenu />
          </div>
        </div>
      </header>
      {showNotifications && (
        <Dialog title="Notifications" onClose={() => setShowNotifications(false)}>
          {!count && <p>Aucune notification pour le moment.</p>}
          {alerts.map((t) => (
            <article key={t.id} className="exp-item">
              <small>
                {team.state(t) === 'CREATED' ? 'Demande en attente' : 'Intervention'}
                {team.late(t) && ' · Ajoutée après fermeture'}
              </small>
              <button type="button" className="exp-link" onClick={() => navigate(true, t)}>
                {t.name}
              </button>
              <small>{t.scheduledDate ? formatDay(t.scheduledDate) : 'À planifier'}</small>
            </article>
          ))}
          {events.map((event, index) => {
            const refused =
              event.taskId != null &&
              team.tasks.find((t) => t.id === event.taskId && team.state(t) === 'REFUSED')
            return (
              <div key={index}>
                <small>{event.date}</small>
                {refused ? (
                  <button
                    type="button"
                    className="exp-link"
                    onClick={() => navigate(true, refused)}
                  >
                    {event.message}
                  </button>
                ) : (
                  <p>{event.message}</p>
                )}
              </div>
            )
          })}
          <small>Ces notifications sont enregistrées uniquement sur ce navigateur.</small>
        </Dialog>
      )}
    </>
  )
}
