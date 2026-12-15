import React, { useRef, useState } from 'react'
import dayjs from 'dayjs'
import { SemesterGrid } from '../components/SemesterGrid.jsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MonthGrid } from '../components/MonthGrid.jsx'
import { WeekGrid } from '../components/WeekGrid.jsx'
import { PlanningDetail } from '../components/PlanningDetail.jsx'
import '../styles/calendar.css'
import {
  PLANNING_STATUSES,
  PLANNING_LEGEND,
  displayStatus,
  taskType,
  taskEnd,
  reschedule,
} from '../tasks.js'
import { Dialog } from '../components/Dialog.jsx'

const DATE = 'YYYY-MM-DD'
const VIEWS = { week: 'Semaine', month: 'Mois', semester: 'Semestre' }
function PlanningLegend() {
  return (
    <div className="month-key" aria-label="Légende du planning">
      {Object.entries(PLANNING_LEGEND).map(([value, label]) => (
        <span key={value} className={'status-' + value}>
          {label}
        </span>
      ))}
    </div>
  )
}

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
    return `${start.month() === 0 ? 'Janvier à juin' : 'Juillet à décembre'} ${start.year()}`
  if (start.month() === end.month()) return `${start.date()} au ${prettyDate(end)}`
  return `${start.format(start.year() === end.year() ? 'D MMMM' : 'D MMMM YYYY')} au ${prettyDate(end)}`
}

export function Planning({ tasks, openTask, onSave }) {
  const [date, setDate] = useState(() => dayjs().format(DATE))
  const [view, setView] = useState('month')
  const [query, setQuery] = useState('')
  const [weekend, setWeekend] = useState(true)
  const grid = view === 'month'
  const weekly = view === 'week'
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [proposal, setProposal] = useState(null)
  const [selection, setSelection] = useState(null)
  const origin = useRef(null)
  function select(next) {
    if (!selection || !document.activeElement.closest('.planning-detail'))
      origin.current = document.activeElement
    setSelection(next)
  }
  function closeDetail() {
    setSelection(null)
    const target = origin.current?.isConnected ? origin.current : timeline.current
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const timeline = useRef(null)
  const [start, end] = period(date, view)

  const types = ['Expérimentale', 'Gestion']
  const filtered = tasks.filter(
    (t) =>
      t.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!type || taskType(t) === type) &&
      (!status || displayStatus(t) === status),
  )
  const visible = filtered.filter(
    (t) =>
      t.scheduledDate && t.scheduledDate <= end.format(DATE) && taskEnd(t) >= start.format(DATE),
  )
  const selectedTask = visible.find((t) => t.id === selection?.taskId)
  const showDetail = selection && (!selection.taskId || selectedTask)
  function shift(amount) {
    setSelection(null)
    const next =
      view === 'semester'
        ? semesterStart(date).add(amount * 6, 'month')
        : dayjs(date).add(amount, view)
    setDate(next.format(DATE))
  }

  function propose(event, nextStart, nextEnd, moving = false) {
    const task = visible.find((t) => t.id === event.id)
    if (!task || task.status === 'ARCHIVED') return
    const start = dayjs(nextStart).format(DATE)
    const end = moving
      ? taskEnd({ ...task, scheduledDate: start })
      : dayjs(nextEnd).subtract(1, 'millisecond').format(DATE)
    if (end >= start && (start !== task.scheduledDate || end !== taskEnd(task)))
      setProposal({ task, start, end, moving })
  }

  return (
    <>
      <section className="planning-panel" aria-label="Planning des tâches">
        <div className="planner-toolbar">
          <div className="period-group">
            <button
              className="icon-button"
              onClick={() => shift(-1)}
              aria-label="Période précédente"
            >
              <ChevronLeft size={16} />
            </button>
            <h1 aria-live="polite">{periodLabel(date, view, start, end)}</h1>
            <button className="icon-button" onClick={() => shift(1)} aria-label="Période suivante">
              <ChevronRight size={16} />
            </button>
            {grid && (
              <button className="button small" disabled title="Clôture indisponible dans le lot 1">
                Fermer le planning
              </button>
            )}
          </div>
          <div className="segmented" aria-label="Échelle du planning">
            {Object.entries(VIEWS).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={view === value}
                onClick={() => {
                  if (selection) setDate(selection.day)
                  setView(value)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="calendar-filters" onChange={() => setSelection(null)}>
          <label>
            Recherche
            <input
              type="search"
              placeholder="Rechercher une tâche"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label title="Projets indisponibles dans l’API">
            Projet
            <select disabled>
              <option>Tous les projets</option>
            </select>
          </label>
          <label title="Affectations indisponibles dans l’API">
            Personne
            <select disabled>
              <option>Toute l’équipe</option>
            </select>
          </label>
          <label>
            Type de tâche
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">Tous les types</option>
              {types.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            État
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Tous les états</option>
              {Object.entries(PLANNING_STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button"
            onClick={() => {
              setSelection(null)
              setType('')
              setStatus('')
              setQuery('')
              setWeekend(true)
            }}
          >
            Réinitialiser
          </button>

          <label className="weekend">
            <input
              type="checkbox"
              checked={weekend}
              onChange={(e) => setWeekend(e.target.checked)}
            />
            Afficher le week-end
          </label>
        </div>
        <div className={grid && showDetail ? 'calendar-layout with-detail' : 'calendar-layout'}>
          <div ref={timeline} tabIndex={-1} className="calendar-content">
            {weekly ? (
              <WeekGrid
                start={start}
                tasks={tasks}
                visible={visible}
                weekend={weekend}
                selection={selection}
                select={select}
                propose={propose}
              />
            ) : grid ? (
              <MonthGrid
                start={start}
                tasks={visible}
                weekend={weekend}
                selection={selection}
                select={select}
              />
            ) : (
              <SemesterGrid
                start={start}
                end={end}
                tasks={visible}
                weekend={weekend}
                selection={selection}
                select={select}
              />
            )}
            {!grid && <PlanningLegend />}
          </div>
          {showDetail && (
            <PlanningDetail
              day={selection.day}
              task={selectedTask}
              tasks={visible}
              select={select}
              close={closeDetail}
              edit={openTask}
              filtered={!!(query.trim() || type || status)}
            />
          )}
        </div>
        {!weekly && !visible.length && (
          <p className="empty timeline-empty">Aucun créneau pour cette période et ces filtres.</p>
        )}
        {grid && <PlanningLegend />}
      </section>
      {proposal && (
        <Dialog
          title="Confirmer la modification"
          onClose={() => setProposal(null)}
          onSave={() =>
            onSave(
              proposal.task,
              reschedule(proposal.task, proposal.start, proposal.end, proposal.moving),
            )
          }
          submitLabel="Confirmer"
        >
          <p>
            Le créneau « {proposal.task.name} » sera planifié du {prettyDate(proposal.start)} au{' '}
            {prettyDate(proposal.end)} inclus.{' '}
            {!proposal.moving && 'La durée estimée sera ajustée en jours entiers.'}
          </p>
        </Dialog>
      )}
    </>
  )
}
