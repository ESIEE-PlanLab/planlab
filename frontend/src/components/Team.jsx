import React, { createContext, useContext, useState, useRef } from 'react'
import { permissions } from '../experimental.js'
import dayjs from 'dayjs'
import { dailyLoad, number, formatDay, conflicts, absent, impact } from '../experimental.js'
import { taskEnd, reschedule } from '../tasks.js'
import '../styles/experimental.css'

const KEY = 'planlab.experimental.v1'
const initial = { people: [], absences: [], closed: {}, details: {}, events: [] }
const Team = createContext(null)
export function PersonalScope({ children }) {
  return <Team.Provider value={null}>{children}</Team.Provider>
}
export const useTeam = () => useContext(Team)
export function TeamProvider({ children, tasks: source, save: saveServer, notify, profile }) {
  const [preview, setPreview] = useState('reader')
  const local = !profile
  const actor =
    profile ??
    (preview.startsWith('@') ? { role: 'technician', name: preview.slice(1) } : { role: preview })
  const { manage, admin } = permissions(actor)
  const key = local ? KEY + '.preview' : KEY
  const [data, setData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') || initial
    } catch {
      return initial
    }
  })
  const [panel, setPanel] = useState(null)
  const latest = useRef(data)
  const drafts = data.drafts || {}
  const tasks = local
    ? [
        ...source.map((t) => ({ ...t, ...drafts[t.id] })),
        ...Object.values(drafts).filter((t) => t.id < 0),
      ]
    : source
  const meta = (t) => data.details[t.id] || {}
  const state = (t) =>
    t.status === 'CREATED' && meta(t).refused
      ? 'REFUSED'
      : t.status === 'VALIDATED' && meta(t).started
        ? 'RUNNING'
        : t.status
  const active = tasks.filter((t) => state(t) !== 'REFUSED')
  function update(changes, message, taskId) {
    const next = {
      ...latest.current,
      ...changes,
      events: [
        { message, taskId, date: new Date().toLocaleString('fr') },
        ...latest.current.events,
      ].slice(0, 50),
    }
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      throw Error('Enregistrement local impossible. Vérifiez le stockage du navigateur.')
    }
    latest.current = next
    setData(next)
    notify(message + ' · Enregistré uniquement sur ce navigateur.')
  }
  async function save(task, fields) {
    const rights = permissions(actor, meta(task).staff)
    const progress =
      fields.status === 'DONE' && state(task) === 'RUNNING' && Object.keys(fields).length === 1
    if (!manage && !(rights.progress && progress))
      throw Error('Action non autorisée pour ce profil.')
    if (!local) return saveServer(task, fields)
    const saved = { ...task, ...fields, id: task.id ?? -Date.now() }
    update({ drafts: { ...drafts, [saved.id]: saved } }, 'Intervention enregistrée · ' + saved.name)
    return saved
  }
  function change(task, fields, message) {
    update(
      { details: { ...data.details, [task.id]: { ...meta(task), ...fields } } },
      message,
      fields.refused ? task.id : undefined,
    )
  }
  const closed = (date) => data.closed[date?.slice(0, 7)]
  const late = (t) => {
    const snapshot = closed(t.scheduledDate || meta(t).from)
    return snapshot && !snapshot.includes(t.id)
  }
  const open = (name, task, extra = {}) => setPanel({ name, task, ...extra })
  const close = () => setPanel(null)
  function clearPreview() {
    if (!local || !admin) return
    localStorage.removeItem(key)
    latest.current = initial
    setData(initial)
    notify('Simulation réinitialisée. Les tâches du serveur sont inchangées.')
  }
  const load = (date) => dailyLoad(active, date, data)
  return (
    <Team.Provider
      value={{
        actor,
        manage,
        admin,
        local,
        preview,
        setPreview,
        clearPreview,
        data,
        update,
        change,
        meta,
        load,
        active,
        tasks,
        state,
        open,
        close,
        panel,
        save,
        closed,
        late,
        notify: (message) => notify(message + (local ? ' · Simulation locale.' : '')),
      }}
    >
      {children}
    </Team.Provider>
  )
}

export function Overload({ date }) {
  const team = useTeam()
  const excess = team?.load(date).excess
  return excess > 0 ? <span className="exp-overload">Surcharge +{number(excess)}</span> : null
}

export function Actions({ task, compact = false }) {
  const team = useTeam()
  if (!team) return null
  const { state, open, meta, late, data, manage } = team
  const status = state(task)
  const staff = meta(task).staff || []
  const { progress } = permissions(team.actor, staff)
  const available = staff.filter(
    (p) => !absent(data.absences, p, task.scheduledDate, taskEnd(task)),
  )
  const editable = ['CREATED', 'VALIDATED', 'RUNNING'].includes(status)
  return (
    <div className="exp-actions">
      {late(task) && <small className="status-CREATED">Ajoutée après fermeture</small>}
      {staff.length > 0 && !compact && (
        <p>{staff.map((p) => p + (available.includes(p) ? '' : ' (absent)')).join(', ')}</p>
      )}
      {staff.length > 0 && available.length < task.minStaff && editable && (
        <p className="exp-warning">
          Affectation à vérifier · {available.length} / {task.minStaff} disponibles
        </p>
      )}
      {manage && status === 'CREATED' && task.scheduledDate && (
        <button className="button primary" onClick={() => open('validate', task)}>
          Valider
        </button>
      )}
      {manage && editable && (
        <button className="button" onClick={() => open('move', task)}>
          {task.scheduledDate ? 'Reporter' : 'Planifier'}
        </button>
      )}
      {manage && status === 'CREATED' && (
        <button className="button exp-danger" onClick={() => open('refuse', task)}>
          Refuser
        </button>
      )}
      {manage && status === 'REFUSED' && (
        <button className="button" onClick={() => open('restore', task)}>
          Remettre en attente
        </button>
      )}
      {!compact && editable && (
        <>
          {manage && (
            <button className="button" onClick={() => open('assign', task)}>
              {staff.length ? 'Ajuster l’affectation' : 'Affecter les techniciens'}
            </button>
          )}
          {team.admin && staff.length > 0 && (
            <button className="button" onClick={() => open('swap', task)}>
              Échanger
            </button>
          )}
          {progress && status === 'VALIDATED' && (
            <button className="button primary" onClick={() => open('start', task)}>
              Démarrer l’intervention
            </button>
          )}
          {progress && status === 'RUNNING' && (
            <button className="button primary" onClick={() => open('finish', task)}>
              Marquer comme terminée
            </button>
          )}
        </>
      )}
      {!compact && (
        <button className="button" onClick={() => open('links', task)}>
          Voir les tâches liées
        </button>
      )}
    </div>
  )
}

export function TeamTools({ day, create, reset }) {
  const team = useTeam()
  const { open, data } = team
  return (
    <div className="exp-tools">
      {team.local && (
        <label>
          Profil simulé{' '}
          <select
            value={team.preview}
            onChange={(e) => {
              team.close()
              reset()
              team.setPreview(e.target.value)
            }}
          >
            <option value="reader">Lecture seule</option>
            <option value="manager">Responsable technique</option>
            {data.people.map((p) => (
              <option key={p} value={'@' + p}>
                Technicien · {p}
              </option>
            ))}
            <option value="admin">Administrateur</option>
          </select>
        </label>
      )}
      {team.admin && (
        <button className="button primary" onClick={() => create({ experimental: true }, day)}>
          Nouvelle intervention
        </button>
      )}
      {team.manage && (
        <>
          <button className="button" onClick={() => open('absence')}>
            Déclarer une absence
          </button>
          {team.local && team.admin && data.events.length > 0 && (
            <button className="button" onClick={() => open('clear')}>
              Réinitialiser la simulation
            </button>
          )}
        </>
      )}
    </div>
  )
}

export function MovePanel({ task, done }) {
  const team = useTeam()
  const { data, meta, active, close, save, closed, notify, panel } = team
  const [date, setDate] = useState(
    panel.date ||
      (task.scheduledDate
        ? dayjs(task.scheduledDate)
            .add(
              dayjs(task.scheduledDate).day() === 5
                ? 3
                : dayjs(task.scheduledDate).day() === 6
                  ? 2
                  : 1,
              'day',
            )
            .format('YYYY-MM-DD')
        : meta(task).from || dayjs().format('YYYY-MM-DD')),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = {
    ...task,
    scheduledDate: date,
    estimatedDurationDays: panel.duration ?? task.estimatedDurationDays,
  }
  const warnings = conflicts(next, active, data.details)
  const changes = date ? impact(active, task, next, data) : []
  const info = meta(task)
  async function confirm(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await save(task, reschedule(next, date, null, true))
      const lifted = changes.some((c) => c.before.excess > 0 && c.after.excess === 0)
      notify(
        'Créneau enregistré au ' +
          formatDay(date) +
          '.' +
          (lifted ? ' Surcharge levée sur le créneau initial.' : ''),
      )
      close()
      done(next)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <form className="exp-move" onSubmit={confirm}>
      <h2>{task.scheduledDate ? 'Reporter la tâche' : 'Planifier la tâche'}</h2>
      <p>
        {task.name} · {info.project || 'Projet non renseigné'}
      </p>
      {task.scheduledDate && (
        <small>
          Créneau actuel · {formatDay(task.scheduledDate)} – {formatDay(taskEnd(task))}
        </small>
      )}
      <label>
        Nouvelle date proposée
        <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {(info.from || info.to) && (
        <small>
          Fenêtre souhaitée · {info.from || '—'} → {info.to || '—'}
        </small>
      )}
      {date && (
        <p>
          Fin prévue le {formatDay(taskEnd(next))} · {number(next.estimatedDurationDays)} j
        </p>
      )}
      <h3>Effet sur la charge</h3>
      <small>
        {team.local
          ? 'Simulation locale du déplacement.'
          : 'Estimation · la confirmation enregistre le créneau sur le serveur.'}
      </small>
      <small>Avant le report → Après le report</small>
      {changes.map(({ date, before, after }) => (
        <div className="exp-impact" key={date}>
          <strong>{formatDay(date)}</strong>
          <div>
            {number(before.total)} / {number(before.capacity)} → {number(after.total)} /{' '}
            {number(after.capacity)}
          </div>
          {after.excess == null ? (
            <small>Capacité ou durée à renseigner</small>
          ) : after.excess > 0 ? (
            <span className="exp-warning">Surcharge +{number(after.excess)}</span>
          ) : (
            <small>
              {before.excess
                ? 'Surcharge levée'
                : after.total === after.capacity
                  ? 'Capacité atteinte'
                  : 'Capacité disponible'}
            </small>
          )}
        </div>
      ))}
      {date && closed(date) && (
        <p className="exp-warning">Planning fermé. Ce changement sera signalé localement.</p>
      )}
      {warnings.map((w) => (
        <p className="exp-warning" key={w}>
          {w}
        </p>
      ))}
      {date &&
        !warnings.length &&
        (info.previous || active.some((t) => meta(t).previous === task.id)) && (
          <p className="exp-ok">Dépendances respectées</p>
        )}
      {error && <p role="alert">{error}</p>}
      <div className="exp-actions">
        <button type="button" className="button" disabled={busy} onClick={close}>
          Annuler
        </button>
        <button
          className="button primary"
          disabled={
            busy ||
            !date ||
            warnings.length > 0 ||
            (date === task.scheduledDate &&
              next.estimatedDurationDays === task.estimatedDurationDays)
          }
        >
          Confirmer le déplacement
        </button>
      </div>
    </form>
  )
}
