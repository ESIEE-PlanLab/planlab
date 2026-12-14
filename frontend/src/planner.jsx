import React, { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { Scheduler, SchedulerData, CellUnit, ViewType, wrapperFun } from 'react-big-schedule'
import {
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import { COLORS, STATUSES, TYPES } from './data.js'
import { Status } from './projects.jsx'

const UNASSIGNED = '__unassigned__'
const DATE = 'YYYY-MM-DD'
const VIEWS = { week: 'Semaine', month: 'Mois', semester: 'Semestre' }
const VIEW_TYPES = {
  week: ViewType.Week,
  month: ViewType.Month,
  semester: ViewType.Custom,
}
const Timeline = wrapperFun(Scheduler)

function semesterStart(date) {
  const current = dayjs(date)
  return current.startOf('year').add(current.month() < 6 ? 0 : 6, 'month')
}

function period(date, view) {
  const current = dayjs(date).locale('fr')
  if (view === 'semester') {
    const start = semesterStart(date)
    return [start, start.add(6, 'month').subtract(1, 'day')]
  }
  return [current.startOf(view), current.endOf(view)]
}

const prettyDate = (value) => dayjs(value).locale('fr').format('D MMMM YYYY')

function periodLabel(date, view, start, end) {
  if (view === 'month') return dayjs(date).locale('fr').format('MMMM YYYY')
  if (view === 'semester')
    return `${start.month() === 0 ? 'Janvier – juin' : 'Juillet – décembre'} ${start.year()}`
  if (start.month() === end.month()) return `${start.date()} – ${prettyDate(end)}`
  return `${start.format(start.year() === end.year() ? 'D MMM' : 'D MMM YYYY')} – ${prettyDate(end)}`
}

export function Dialog({ title, onClose, onSave, submitLabel = 'Enregistrer', children }) {
  const ref = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget))
      if ('nom' in values) {
        values.nom = values.nom.trim()
        if (!values.nom) throw new Error('Saisissez un nom.')
      }
      if ('description' in values) values.description = values.description.trim()
      await onSave(values)
      onClose()
    } catch (error) {
      setError(error.message)
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <form onSubmit={submit}>
        <header className="dialog-header">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </header>
        <div className="dialog-body">
          {children}
          {error && (
            <p className="error-banner banner" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="dialog-actions">
          <button type="button" className="button" disabled={saving} onClick={onClose}>
            {onSave ? 'Annuler' : 'Fermer'}
          </button>
          {onSave && (
            <button className="button primary" disabled={saving}>
              {saving ? 'Enregistrement…' : submitLabel}
            </button>
          )}
        </footer>
      </form>
    </dialog>
  )
}

export function SlotForm({ tasks, projects, slot, taskId, date, onClose, onSave }) {
  const [start, setStart] = useState(slot?.start ?? date ?? dayjs().format(DATE))
  const [end, setEnd] = useState(slot?.end ?? start)

  function save(values) {
    const task = tasks.find((item) => String(item.id) === values.taskId)
    if (!task) throw new Error('Sélectionnez une tâche expérimentale.')
    if (values.end < values.start)
      throw new Error('Choisissez une fin égale ou postérieure au début.')
    const people = [
      ...new Set(
        values.people
          .split(',')
          .map((person) => person.trim())
          .filter(Boolean),
      ),
    ]
    return onSave({
      taskId: task.id,
      start: values.start,
      end: values.end,
      people,
    })
  }

  return (
    <Dialog
      title={slot ? 'Modifier le créneau' : 'Planifier un créneau'}
      onClose={onClose}
      onSave={save}
    >
      <label>
        Tâche expérimentale
        <select required name="taskId" defaultValue={slot?.taskId ?? taskId ?? ''}>
          <option value="" disabled>
            Choisir une tâche
          </option>
          {tasks.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nom} · {projects.find((project) => project.id === item.projectId)?.nom}
            </option>
          ))}
        </select>
      </label>
      <div className="date-fields">
        <label>
          Début
          <input
            type="date"
            name="start"
            required
            value={start}
            onChange={(event) => {
              const next = event.target.value
              setStart(next)
              if (next > end) setEnd(next)
            }}
          />
        </label>
        <label>
          Fin incluse
          <input
            type="date"
            name="end"
            required
            min={start}
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
      </div>
      <label>
        Personnes affectées
        <input
          name="people"
          maxLength={255}
          defaultValue={slot?.people.join(', ')}
          placeholder="Camille Martin, Hugo Petit"
        />
        <small>Séparez les noms par des virgules. Ce champ est facultatif.</small>
      </label>
      <p className="hint">Les dates et les affectations sont enregistrées dans ce navigateur.</p>
    </Dialog>
  )
}

export function TaskDetail({
  task,
  projects,
  slots,
  selectedSlot,
  onClose,
  onSave,
  onEdit,
  onDelete,
}) {
  if (!task) return null
  const relevantSlots = selectedSlot ? [selectedSlot] : slots
  return (
    <Dialog
      key={task.id}
      title={task.nom}
      onClose={onClose}
      onSave={({ statut }) => (statut === task.statut ? undefined : onSave(task, statut))}
      submitLabel="Enregistrer le statut"
    >
      <div className="task-meta">
        <span>{projects.find((project) => project.id === task.projectId)?.nom}</span>
        <span>{TYPES[task.type]}</span>
      </div>
      <label>
        Statut
        <select name="statut" defaultValue={task.statut ?? 'A_FAIRE'}>
          {Object.entries(STATUSES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {relevantSlots.map((slot) => (
        <article className="slot-card" key={slot.id}>
          <strong>
            {slot.start === slot.end
              ? prettyDate(slot.start)
              : `${prettyDate(slot.start)} – ${prettyDate(slot.end)}`}
          </strong>
          <p>{slot.people.join(', ') || 'Sans affectation'}</p>
          <div className="inline-actions">
            <button type="button" className="button small" onClick={() => onEdit(slot)}>
              Modifier le créneau
            </button>
            <button type="button" className="text-button danger" onClick={() => onDelete(slot)}>
              Retirer
            </button>
          </div>
        </article>
      ))}
    </Dialog>
  )
}

export function Planner({
  projects,
  tasks,
  slots,
  projectFilter,
  setProjectFilter,
  openTask,
  onNew,
  onSave,
}) {
  const [date, setDate] = useState(() => dayjs().format(DATE))
  const [view, setView] = useState('week')
  const [person, setPerson] = useState('')
  const [status, setStatus] = useState('')
  const [proposal, setProposal] = useState(null)
  const timeline = useRef(null)
  const [width, setWidth] = useState(900)
  const [start, end] = period(date, view)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(timeline.current)
    return () => observer.disconnect()
  }, [])

  const taskById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks])
  const validSlots = useMemo(
    () => slots.filter((slot) => taskById.has(slot.taskId)),
    [slots, taskById],
  )
  const people = useMemo(
    () =>
      [
        ...new Set(validSlots.flatMap((slot) => (slot.people.length ? slot.people : [UNASSIGNED]))),
      ].sort((a, b) => a.localeCompare(b, 'fr')),
    [validSlots],
  )
  const filteredTasks = tasks.filter(
    (task) =>
      (!projectFilter || String(task.projectId) === projectFilter) &&
      (!status || task.statut === status),
  )
  const filteredIds = new Set(filteredTasks.map((task) => task.id))
  const activePerson = people.includes(person) ? person : ''
  const visibleSlots = validSlots.filter(
    (slot) =>
      filteredIds.has(slot.taskId) &&
      slot.start <= end.format(DATE) &&
      slot.end >= start.format(DATE) &&
      (!activePerson ||
        (activePerson === UNASSIGNED ? !slot.people.length : slot.people.includes(activePerson))),
  )
  const resources = activePerson ? [activePerson] : people.length ? people : [UNASSIGNED]
  const scheduledIds = new Set(validSlots.map((slot) => slot.taskId))
  const pending = filteredTasks.filter((task) => !scheduledIds.has(task.id))
  const resourceName = (name) => (name === UNASSIGNED ? 'Sans affectation' : name)

  const editable = view !== 'semester'
  const resourceWidth = width < 650 ? 125 : 175
  const cellCount = view === 'week' ? 7 : view === 'month' ? end.date() : 6
  const cellWidth = Math.max(
    view === 'month' ? 44 : 100,
    Math.floor((width - resourceWidth - 2) / cellCount),
  )
  const scheduler = new SchedulerData(
    date,
    VIEW_TYPES[view],
    false,
    false,
    {
      headerEnabled: false,
      schedulerWidth: width,
      weekResourceTableWidth: resourceWidth,
      monthResourceTableWidth: resourceWidth,
      customResourceTableWidth: resourceWidth,
      weekCellWidth: cellWidth,
      monthCellWidth: cellWidth,
      customCellWidth: cellWidth,
      eventItemHeight: 29,
      eventItemLineHeight: 36,
      nonAgendaSlotMinHeight: 54,
      eventItemPopoverEnabled: false,
      resourceName: 'Équipe technique',
      displayWeekend: true,
      creatable: false,
      crossResourceMove: false,
      dragAndDropEnabled: editable,
      movable: editable,
      startResizable: editable,
      endResizable: editable,
      nonAgendaOtherCellHeaderFormat: view === 'month' ? 'D' : 'ddd|D MMM',
      nonAgendaMonthCellHeaderFormat: 'MMM|YYYY',
    },
    {
      getCustomDateFunc: () => ({
        startDate: start.format(DATE),
        endDate: end.format(DATE),
        cellUnit: CellUnit.Month,
      }),
    },
  )
  scheduler.setSchedulerLocale('fr')
  scheduler.config.resourceName = 'Équipe technique'
  scheduler.setResources(resources.map((name) => ({ id: name, name: resourceName(name) })))
  scheduler.setEvents(
    visibleSlots
      .flatMap((slot) => {
        const task = taskById.get(slot.taskId)
        return (slot.people.length ? slot.people : [UNASSIGNED])
          .filter((name) => !activePerson || activePerson === name)
          .map((name) => ({
            id: JSON.stringify([slot.id, name]),
            resourceId: name,
            slotId: slot.id,
            title: task.nom,
            start: `${slot.start} 00:00:00`,
            end: `${dayjs(slot.end).add(1, 'day').format(DATE)} 00:00:00`,
            bgColor: COLORS[task.statut] ?? '#546478',
          }))
      })
      .sort((a, b) => a.start.localeCompare(b.start)),
  )

  function shift(amount) {
    const next =
      view === 'semester'
        ? semesterStart(date).add(amount * 6, 'month')
        : dayjs(date).add(amount, view)
    setDate(next.format(DATE))
  }

  function propose(event, nextStart, nextEnd, moving = false) {
    const slot = validSlots.find((item) => item.id === event.slotId)
    if (!slot) return
    const start = dayjs(nextStart).format(DATE)
    const end = moving
      ? dayjs(start).add(dayjs(slot.end).diff(slot.start, 'day'), 'day').format(DATE)
      : dayjs(nextEnd).subtract(1, 'millisecond').format(DATE)
    if (end >= start && (start !== slot.start || end !== slot.end))
      setProposal({ slot, start, end })
  }

  return (
    <>
      <section className="panel planning-panel" aria-label="Planning expérimental">
        <div className="planner-toolbar">
          <div className="period-group">
            <span className="tile-icon">
              <CalendarDays size={20} />
            </span>
            <h2 aria-live="polite">{periodLabel(date, view, start, end)}</h2>
            <div className="date-navigation">
              <button
                className="icon-button"
                onClick={() => shift(-1)}
                aria-label="Période précédente"
              >
                <ChevronLeft size={19} />
              </button>
              <button
                className="icon-button"
                onClick={() => shift(1)}
                aria-label="Période suivante"
              >
                <ChevronRight size={19} />
              </button>
            </div>
            <button className="button small" onClick={() => setDate(dayjs().format(DATE))}>
              Aujourd’hui
            </button>
          </div>
          <div className="segmented" aria-label="Échelle du planning">
            {Object.entries(VIEWS).map(([value, label]) => (
              <button key={value} aria-pressed={view === value} onClick={() => setView(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="filters">
          <span className="filter-label">
            <Filter size={17} /> Filtres
          </span>
          <label>
            Projet
            <select
              value={projectFilter}
              onChange={(event) => setProjectFilter(event.target.value)}
            >
              <option value="">Tous les projets</option>
              {projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Personne
            <select value={activePerson} onChange={(event) => setPerson(event.target.value)}>
              <option value="">Toutes les personnes</option>
              {people.map((name) => (
                <option key={name} value={name}>
                  {resourceName(name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Statut
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {(projectFilter || activePerson || status) && (
            <button
              className="text-button reset"
              onClick={() => {
                setProjectFilter('')
                setPerson('')
                setStatus('')
              }}
            >
              <RotateCcw size={15} /> Réinitialiser
            </button>
          )}
        </div>
        <div className="timeline" ref={timeline} tabIndex={0} aria-label="Calendrier défilable">
          <Timeline
            schedulerData={scheduler}
            prevClick={() => shift(-1)}
            nextClick={() => shift(1)}
            onSelectDate={(_, next) => setDate(next)}
            onViewChange={() => {}}
            eventItemClick={(_, event) => {
              const slot = validSlots.find((item) => item.id === event.slotId)
              if (slot) openTask(taskById.get(slot.taskId), slot)
            }}
            moveEvent={(_, event, _resource, _name, start, end) => propose(event, start, end, true)}
            updateEventStart={(_, event, start) => propose(event, start, event.end)}
            updateEventEnd={(_, event, end) => propose(event, event.start, end)}
          />
        </div>
        {!visibleSlots.length && (
          <p className="empty timeline-empty">Aucun créneau pour cette période et ces filtres.</p>
        )}
        <div className="planner-footer">
          <span>
            {visibleSlots.length} {visibleSlots.length === 1 ? 'créneau' : 'créneaux'} sur la
            période
          </span>
          <div className="legend" aria-label="Légende des statuts">
            {Object.entries(STATUSES).map(([value, label]) => (
              <span key={value}>
                <i style={{ background: COLORS[value] }} />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>
      <section className="panel pending-panel">
        <div className="panel-heading">
          <div className="panel-title">
            <span className="tile-icon">
              <CalendarClock size={19} />
            </span>
            <h2>
              Tâches à planifier <span className="count">{pending.length}</span>
            </h2>
          </div>
        </div>
        {pending.length ? (
          <ul className="pending-list">
            {pending.map((task) => (
              <li key={task.id}>
                <div>
                  <button className="text-button" onClick={() => openTask(task)}>
                    {task.nom}
                  </button>
                  <small>{projects.find((item) => item.id === task.projectId)?.nom}</small>
                </div>
                <Status value={task.statut} />
                <button className="button small" onClick={() => onNew(task.id, date)}>
                  <Plus size={16} /> Planifier
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            Aucune tâche expérimentale sans créneau pour ces filtres de projet et de statut.
          </p>
        )}
      </section>
      {proposal && (
        <Dialog
          title="Confirmer la modification"
          onClose={() => setProposal(null)}
          onSave={() =>
            onSave({ ...proposal.slot, start: proposal.start, end: proposal.end }, proposal.slot)
          }
          submitLabel="Confirmer"
        >
          <p>
            Le créneau « {taskById.get(proposal.slot.taskId)?.nom} » sera planifié du{' '}
            {prettyDate(proposal.start)} au {prettyDate(proposal.end)} inclus.
          </p>
        </Dialog>
      )}
    </>
  )
}
