import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { projectService } from '../services/project/project.service.ts'
import { tasksApi } from '../services/taskService.js'
import { listTechnicians } from '../services/users.js'
import { permissions, loadInputs } from '../experimental.js'
import dayjs from 'dayjs'
import { dailyLoad, number, formatDay, conflicts, absent, impact, reportError, proposedDate } from '../experimental.js'
import { taskEnd, reschedule } from '../tasks.js'
import '../styles/experimental.css'

const KEY = 'planlab.experimental.v1'
const initial = { people: [], absences: [], closed: {}, details: {}, events: [] }
const Team = createContext(null)
const ProjectsContext = createContext(projectService)
export const useProjectService = () => useContext(ProjectsContext)
const TaskDetails = createContext({})
export const useTaskDetails = () => useContext(TaskDetails)
export function PersonalScope({ children }) {
  return <Team.Provider value={null}>{children}</Team.Provider>
}
export const useTeam = () => useContext(Team)
/**
 * Contexte du planning expérimental.
 * - En démonstration (profile.demo), tout reste dans le navigateur : équipe, affectations, absences.
 * - Avec le serveur, les statuts, créneaux et affectations sont enregistrés par l'API ; l'équipe
 *   technique vient de GET /users. Les absences, la fermeture du planning, les équipements, les
 *   fenêtres et les notifications restent locales tant que le backend ne les gère pas.
 * onReplace(task) remplace une tâche modifiée par l'API dans la liste de l'application.
 */
export function TeamProvider({
  children,
  tasks: source,
  save: saveServer,
  onReplace = () => {},
  notify,
  profile,
  projects = projectService,
  availability = null,
}) {
  const local = !!profile.demo
  const actor = profile
  const { manage, admin } = permissions(actor)
  // Membres de l'équipe technique enregistrés sur le serveur : [{ id, name }]
  const [technicians, setTechnicians] = useState([])
  useEffect(() => {
    if (local) return
    let current = true
    listTechnicians()
      .then((list) => current && setTechnicians(list))
      .catch(() => current && setTechnicians([]))
    return () => {
      current = false
    }
  }, [local])
  const nameOf = (id) => technicians.find((t) => t.id === id)?.name ?? 'Technicien n° ' + id
  const idOf = (name) => technicians.find((t) => t.name === name)?.id
  const key =
    local && profile.role === 'visitor'
      ? KEY + '.demo.visitor'
      : local
        ? KEY + '.preview'
        : KEY + '.' + profile.id
  const [stored, setData] = useState(() => {
    try {
      const existing = JSON.parse(localStorage.getItem(key) || 'null')
      return existing || initial
    } catch {
      return initial
    }
  })
  const [panel, setPanel] = useState(null)
  const latest = useRef(stored)
  // Avec le serveur, l'équipe affichée est celle des comptes techniques, pas la liste locale.
  const data = local ? stored : { ...stored, people: technicians.map((t) => t.name) }
  const drafts = data.drafts || {}
  const tasks =
    local && actor.role !== 'visitor'
      ? [
          ...source.map((t) => ({ ...t, ...drafts[t.id], links: t.links })),
          ...Object.values(drafts).filter((t) => t.id < 0),
        ]
      : source
  // Affectations : noms simulés en démonstration, comptes affectés (assigneeIds) avec le serveur.
  const meta = (t) => {
    const details = data.details[t.id] || {}
    return {
      ...details,
      project: details.project || t.projectName,
      ...(t.staff ? { staff: t.staff } : {}),
      ...(!local && t.assigneeIds ? { staff: t.assigneeIds.map(nameOf) } : {}),
    }
  }
  // État affiché : les statuts du serveur, complétés par les choix simulés en démonstration.
  const state = (t) =>
    t.status === 'REFUSED' || (t.status === 'CREATED' && meta(t).refused)
      ? 'REFUSED'
      : t.status === 'IN_PROGRESS' || (t.status === 'VALIDATED' && meta(t).started)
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
    if (fields.scheduledDate !== task.scheduledDate && reportError(fields.scheduledDate))
      throw Error(reportError(fields.scheduledDate))
    const rights = permissions(actor, meta(task).staff, task.assigneeIds)
    // T_3 : un technicien affecté démarre une intervention validée, puis la termine.
    const statusOnly = Object.keys(fields).length === 1 && !!fields.status
    const progress =
      statusOnly &&
      ((fields.status === 'IN_PROGRESS' && state(task) === 'VALIDATED') ||
        (fields.status === 'DONE' && state(task) === 'RUNNING'))
    if (!manage && !(rights.progress && progress))
      throw Error('Action non autorisée pour ce profil.')
    if (!local) return saveServer(task, fields)
    const saved = { ...task, ...fields, id: task.id ?? -Date.now() }
    update({ drafts: { ...drafts, [saved.id]: saved } }, 'Intervention enregistrée · ' + saved.name)
    return saved
  }
  /** TE_5 : remplace les techniciens affectés (noms affichés), sur le serveur ou en simulation. */
  async function assign(task, names) {
    if (!manage) throw Error('Action non autorisée pour ce profil.')
    if (local) return change(task, { staff: names }, task.name + ' · Affectation enregistrée')
    const ids = names.map(idOf)
    if (ids.some((id) => id == null)) throw Error('Technicien inconnu. Actualisez la page.')
    onReplace(await tasksApi.assign(task.id, ids))
    notify(task.name + ' · Affectation enregistrée pour ' + names.join(', '))
  }
  /** T_4 : le technicien connecté cède sa place à un collègue (en simulation : n'importe qui). */
  async function exchange(task, out, name) {
    if (local) {
      const staff = meta(task).staff || []
      return change(
        task,
        { staff: staff.map((p) => (p === out ? name : p)) },
        task.name + ' · ' + out + ' → ' + name,
      )
    }
    const id = idOf(name)
    if (id == null) throw Error('Technicien inconnu. Actualisez la page.')
    onReplace(await tasksApi.exchange(task.id, id))
    notify(task.name + ' · ' + out + ' → ' + name)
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
  // Capacité : avec le serveur, les techniciens enregistrés moins leurs absences (locales).
  const loadData = loadInputs(
    data.details,
    availability ?? (local ? null : { people: data.people, absences: data.absences }),
  )
  const load = (date) => dailyLoad(active, date, loadData)
  return (
    <ProjectsContext.Provider value={projects}>
      <Team.Provider
        value={{
          actor,
          manage,
          admin,
          local,

          clearPreview,
          data,
          update,
          change,
          assign,
          exchange,
          meta,
          load,
          loadData,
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
        <TaskDetails.Provider value={data.details}>{children}</TaskDetails.Provider>
      </Team.Provider>
    </ProjectsContext.Provider>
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
  const { progress } = permissions(team.actor, staff, task.assigneeIds)
  // T_4 : un technicien affecté peut céder sa place ; en simulation, l'administrateur aussi.
  const assignedToMe = staff.includes(team.actor.name)
  const canSwap = staff.length > 0 && (assignedToMe || (team.local && team.admin))
  // TE_5 : le serveur n'accepte d'affecter qu'une tâche validée.
  const assignable = team.local || status !== 'CREATED'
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
          {manage && assignable && (
            <button className="button" onClick={() => open('assign', task)}>
              {staff.length ? 'Ajuster l’affectation' : 'Affecter les techniciens'}
            </button>
          )}
          {canSwap && (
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
    </div>
  )
}

export function TeamTools() {
  const team = useTeam()
  if (team.actor.role !== 'technician' && !team.manage) return null
  return (
    <div className="exp-tools">
      {!team.admin && (
        <button className="button" onClick={() => team.open('absence')}>
          Déclarer une absence
        </button>
      )}
      {team.local && team.admin && team.data.events.length > 0 && (
        <button className="button" onClick={() => team.open('clear')}>
          Réinitialiser la simulation
        </button>
      )}
    </div>
  )
}
export function MovePanel({ task, done }) {
  const team = useTeam()
  const { data, meta, active, close, save, closed, notify, panel } = team
  const [date, setDate] = useState(
    () => panel.date || proposedDate(task.scheduledDate, meta(task).from),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = {
    ...task,
    scheduledDate: date,
    estimatedDurationDays: panel.duration ?? task.estimatedDurationDays,
  }
  const today = dayjs().format('YYYY-MM-DD')
  const dateError = reportError(date, today)
  const warnings = conflicts(next, active, data.details)
  const changes = date ? impact(active, task, next, team.loadData) : []
  const info = meta(task)
  async function confirm(e) {
    e.preventDefault()
    if (!date || reportError(date) || warnings.length) return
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
        <input required type="date" min={today} aria-invalid={!!dateError} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {dateError && <p role="alert" className="exp-warning">{dateError}</p>}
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
            <small>Capacité ou durée indisponible</small>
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
            !!dateError ||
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
