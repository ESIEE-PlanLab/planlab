import React, { useState } from 'react'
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
  tasksOnDay,
  reschedule,
} from '../tasks.js'
import { Dialog } from '../components/Dialog.jsx'
import { TeamTools, MovePanel, useTeam } from '../components/Team.jsx'
import { TeamDialogs } from '../components/TeamDialogs.jsx'
import { TaskSummary } from '../components/TaskSummary.jsx'
import { periodTasks } from '../experimental.js'
import { related } from '../experimental.js'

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

export function Planning({ tasks: source, openTask, onSave, experimental = false, initialTask }) {
  const team = useTeam()
  const tasks = team?.active ?? source
  const [project, setProject] = useState('')
  const [person, setPerson] = useState('')
  const [date, setDate] = useState(() => initialTask?.scheduledDate || dayjs().format(DATE))
  const [view, setView] = useState('month')
  const [query, setQuery] = useState('')
  const [weekend, setWeekend] = useState(true)
  const grid = view === 'month'
  const weekly = view === 'week'
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [proposal, setProposal] = useState(null)
  const [weekFocus, setWeekFocus] = useState(false)
  const [dayFocus, setDayFocus] = useState(false)
  const [taskId, setTaskId] = useState(initialTask?.id ?? null)
  const [start, end] = period(date, view)
  const current = dayjs(date).locale('fr')
  const month = current.format('YYYY-MM')
  const moving = team?.panel?.name === 'move'
  const chain = team && taskId ? related(tasks, team.data.details, taskId) : []
  let day = date
  if (!weekend && (grid || weekly) && (current.day() === 0 || current.day() === 6)) {
    const friday = current.startOf('week').add(4, 'day')
    day = (friday.isBefore(start, 'day') ? friday.add(3, 'day') : friday).format(DATE)
  }
  const selection = {
    day: !dayFocus ? null : day,
    taskId,
    chain: chain.length > 1 ? chain : null,
  }
  function reset() {
    setDayFocus(false)
    setWeekFocus(false)
    setTaskId(null)
    setType('')
    setStatus('')
    setQuery('')
    setProject('')
    setPerson('')
    setWeekend(true)
  }
  function go(task) {
    team.close()
    reset()
    setView('month')
    select({ day: task.scheduledDate, taskId: task.id })
  }
  function select(next) {
    if (moving) team.close()
    setDayFocus((active) => next.taskId == null || (active && next.day === day))
    setDate(next.day)
    setTaskId(next.taskId ?? null)
  }
  function closeDetail() {
    setTaskId(null)
  }

  const types = ['Expérimentale', 'Gestion']
  const filtered = tasks.filter(
    (t) =>
      [t.name, team?.meta(t).project].some((text) =>
        text?.toLowerCase().includes(query.trim().toLowerCase()),
      ) &&
      (!project || team.meta(t).project === project) &&
      (!person ||
        (person === 'none'
          ? !team.meta(t).staff?.length
          : team.meta(t).staff?.includes(person.slice(1)))) &&
      (!type || taskType(t) === type) &&
      (!status || (team?.state(t) ?? displayStatus(t)) === status),
  )
  const visible = filtered.filter(
    (t) =>
      t.scheduledDate && t.scheduledDate <= end.format(DATE) && taskEnd(t) >= start.format(DATE),
  )
  const focused = view === 'semester' && weekFocus
  const first = focused ? current.startOf('week') : start
  const last = focused ? current.endOf('week') : end
  const summary = periodTasks(filtered, first.format(DATE), last.format(DATE), weekend)
  const selectedTask =
    summary.find((t) => t.id === taskId) ??
    (team?.manage && taskId != null
      ? team.tasks.find((t) => t.id === taskId && (!t.scheduledDate || team.state(t) === 'REFUSED'))
      : null)
  const hasFilters = !!(query.trim() || type || status || person || project)
  function shift(amount) {
    setDayFocus(false)
    setWeekFocus(false)
    if (moving) team.close()
    setTaskId(null)
    const next =
      view === 'semester'
        ? semesterStart(date).add(amount * 6, 'month')
        : dayjs(date).add(amount, view)
    const today = dayjs()
    setDate(
      view === 'semester' && next.isSame(semesterStart(today), 'day')
        ? today.format(DATE)
        : next.format(DATE),
    )
  }

  function propose(event, nextStart, nextEnd, moving = false) {
    const task = visible.find((t) => t.id === event.id)
    if (!task || task.status === 'ARCHIVED' || (team && !team.manage)) return
    const start = dayjs(nextStart).format(DATE)
    const end = moving
      ? taskEnd({ ...task, scheduledDate: start })
      : dayjs(nextEnd).subtract(1, 'millisecond').format(DATE)
    if (end >= start && (start !== task.scheduledDate || end !== taskEnd(task))) {
      if (team)
        return team.open('move', task, {
          date: start,
          duration: reschedule(task, start, end, moving).estimatedDurationDays,
        })
      setProposal({ task, start, end, moving })
    }
  }

  const sidebar = moving ? (
    <MovePanel key={team.panel.task.id} task={team.panel.task} done={go} />
  ) : !selectedTask && (team || !dayFocus) ? (
    <TaskSummary
      key={dayFocus ? day : 'summary'}
      tasks={dayFocus ? tasksOnDay(summary, day) : summary}
      period={
        dayFocus
          ? current.format('dddd D MMMM YYYY')
          : periodLabel(date, focused ? 'week' : view, first, last)
      }
      clearDay={dayFocus ? () => setDayFocus(false) : null}
      filtered={hasFilters}
      open={(task) => setTaskId(task.id)}
      clearWeek={focused ? () => setWeekFocus(false) : null}
    />
  ) : (
    <PlanningDetail
      key={day + '-' + selectedTask?.id}
      pinned
      returnLabel={
        selectedTask && dayFocus
          ? 'Revenir aux tâches du jour'
          : focused
            ? 'Revenir aux tâches de la semaine'
            : 'Revenir au récapitulatif'
      }
      day={day}
      task={selectedTask}
      tasks={summary}
      select={select}
      close={selectedTask ? closeDetail : () => setDayFocus(false)}
      edit={openTask}
      filtered={hasFilters}
    />
  )
  return (
    <>
      <section
        className="planning-panel"
        aria-label={experimental ? 'Planning expérimental' : 'Planning personnel'}
      >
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
            {team &&
              grid &&
              (team.closed(date) ? (
                <span className="exp-ok">Planning fermé</span>
              ) : (
                team.manage && (
                  <button className="button small" onClick={() => team.open('close')}>
                    Fermer le planning
                  </button>
                )
              ))}
            {grid && !experimental && (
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
                  if (value === view) return
                  team?.close()
                  setTaskId(null)
                  setDate(dayjs().format(DATE))
                  setWeekFocus(false)
                  setDayFocus(false)
                  setView(value)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {team && <TeamTools day={day} create={openTask} reset={reset} />}
        <div
          className={team ? 'calendar-filters exp-filters' : 'calendar-filters'}
          onChange={() => {
            setTaskId(null)
            if (moving) team.close()
          }}
        >
          <label>
            Recherche
            <input
              type="search"
              placeholder={team ? 'Tâche ou projet' : 'Rechercher une tâche'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label title={team ? undefined : 'Projets indisponibles dans l’API'}>
            Projet
            <select disabled={!team} value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">Tous les projets</option>
              {team &&
                [...new Set(tasks.map((t) => team.meta(t).project).filter(Boolean))].map((p) => (
                  <option key={p}>{p}</option>
                ))}
            </select>
          </label>
          <label title={team ? undefined : 'Affectations indisponibles dans l’API'}>
            Personne
            <select disabled={!team} value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">Toute l’équipe</option>
              {team && <option value="none">Sans affectation</option>}
              {team?.data.people.map((p) => (
                <option key={p} value={'@' + p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          {!experimental && (
            <label>
              Type de tâche
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="">Tous les types</option>
                {types.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            État
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Tous les états</option>
              {Object.entries(PLANNING_STATUSES)
                .filter(([k]) =>
                  team ? !['REFUSED', 'TODO'].includes(k) : !['REFUSED', 'RUNNING'].includes(k),
                )
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <button className="button" onClick={reset}>
            Réinitialiser
          </button>

          <label className="weekend">
            <input
              type="checkbox"
              checked={weekend}
              onChange={(e) => {
                if (!e.target.checked && [0, 6].includes(current.day())) setDayFocus(false)
                setWeekend(e.target.checked)
              }}
            />
            Afficher le week-end
          </label>
        </div>
        {weekly && !team && <p className="week-caption">Charge totale de l’équipe</p>}
        <div
          className={
            grid || weekly ? 'calendar-layout with-detail daily-layout' : 'calendar-layout'
          }
        >
          <div className="calendar-content">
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
                sidebar={sidebar}
                weekFocus={weekFocus}
                start={start}
                end={end}
                tasks={filtered}
                weekend={weekend}
                date={date}
                setDate={(next) => {
                  setTaskId(null)
                  setWeekFocus(true)
                  setDate(next)
                }}
              />
            )}
          </div>
          {(grid || weekly) && <div className="daily-sidebar">{sidebar}</div>}
        </div>
        {grid && !team && !visible.length && (
          <p className="empty timeline-empty">Aucun créneau pour cette période et ces filtres.</p>
        )}
        <PlanningLegend />
      </section>
      {team && <TeamDialogs month={month} go={go} />}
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
