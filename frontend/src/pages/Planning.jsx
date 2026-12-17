import React, { useState, useRef, useEffect } from 'react'
import dayjs from 'dayjs'
import { SemesterGrid } from '../components/SemesterGrid.jsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MonthGrid } from '../components/MonthGrid.jsx'
import { WeekGrid } from '../components/WeekGrid.jsx'
import { PlanningDetail, TaskInfo } from '../components/PlanningDetail.jsx'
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
import { TeamTools, MovePanel, useTeam, useTaskDetails } from '../components/Team.jsx'
import { TeamDialogs } from '../components/TeamDialogs.jsx'
import { dependencies, linkCalendar, connectedIds } from '../linkedTasks.js'
import { LinkedTasks } from '../components/LinkedTasks.jsx'
import { TaskSummary } from '../components/TaskSummary.jsx'
import { hasWeekendTask, periodTasks, reportError } from '../experimental.js'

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

export function Planning({
  tasks: source,
  projectScope,
  created,
  createDay,
  openTask,
  onSave,
  experimental = false,
  initialTask,
  constraints = [],
}) {
  const team = useTeam()
  const tasks = team?.active ?? source
  const [project, setProject] = useState('')
  const [person, setPerson] = useState('')
  const [date, setDate] = useState(() => initialTask?.scheduledDate || dayjs().format(DATE))
  const [view, setView] = useState('month')
  const [query, setQuery] = useState('')
  const [weekendChoice, setWeekendChoice] = useState(null)
  const grid = view === 'month'
  const weekly = view === 'week'
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [proposal, setProposal] = useState(null)
  const [weekFocus, setWeekFocus] = useState(false)
  const [dayFocus, setDayFocus] = useState(false)
  const [taskId, setTaskId] = useState(initialTask?.id ?? null)
  const [viewMode, setViewMode] = useState('normal')
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [linkOffset, setLinkOffset] = useState(0)
  const [linkView, setLinkView] = useState('week')
  const beforeLinks = useRef(null)
  const beforeTask = useRef(null)
  const details = useTaskDetails()
  const links = dependencies(tasks, details, constraints)
  const linked = viewMode === 'linkedTasks'
  const selectedLink = linked ? tasks.find((t) => t.id === selectedTaskId) : null
  function hasLinks(id) {
    return links.some((edge) => edge.from === id || edge.to === id)
  }
  function openLinks(id) {
    setTaskId(null)
    beforeLinks.current = {
      query,
      project,
      person,
      type,
      status,
      weekendChoice,
      button: document.activeElement,
    }
    setSelectedTaskId(id)
    setLinkView(grid ? 'month' : 'week')
    setLinkOffset(0)
    setViewMode('linkedTasks')
  }
  function leaveLinks() {
    const saved = beforeLinks.current
    setQuery(saved.query)
    setProject(saved.project)
    setPerson(saved.person)
    setType(saved.type)
    setStatus(saved.status)
    setWeekendChoice(saved.weekendChoice)
    setViewMode('normal')
    setSelectedTaskId(null)
  }
  useEffect(() => {
    if (!linked && beforeLinks.current) {
      beforeLinks.current.button?.focus({ preventScroll: true })
      beforeLinks.current = null
    }
  }, [linked])
  const [start, end] = period(date, view)
  const current = dayjs(date).locale('fr')
  const month = current.format('YYYY-MM')
  const moving = team?.panel?.name === 'move'
  function reset() {
    setDayFocus(false)
    setWeekFocus(false)
    setTaskId(null)
    setType('')
    setStatus('')
    setQuery('')
    setProject('')
    setPerson('')
  }
  useEffect(() => {
    if (!created) return
    reset()
    if (view === 'semester') setView('month')
    setDate(created.scheduledDate)
    setViewMode('normal')
    setSelectedTaskId(null)
  }, [created])
  function go(task) {
    team.close()
    reset()
    setView('month')
    beforeTask.current = null
    setDate(task.scheduledDate)
    if (!linked && hasLinks(task.id)) openLinks(task.id)
    else setTaskId(task.id)
  }
  function select(next) {
    if (moving) team.close()
    if (!linked && next.taskId != null && next.taskId === taskId) {
      closeDetail()
      return
    }
    if (!linked && next.taskId != null && hasLinks(next.taskId)) {
      openLinks(next.taskId)
      return
    }
    if (next.taskId != null && taskId == null) beforeTask.current = { date, dayFocus }
    setDayFocus((active) => next.taskId == null || (active && next.day === day))
    setDate(next.day)
    setTaskId(next.taskId ?? null)
  }
  function closeDetail() {
    if (beforeTask.current) {
      setDate(beforeTask.current.date)
      setDayFocus(beforeTask.current.dayFocus)
      beforeTask.current = null
    }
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
  const chainIds = linked ? connectedIds(links, selectedTaskId) : null
  const linkedMonth = linked && linkView === 'month'
  const linkMonthStart = current.startOf('month')
  const linkStart = linkMonthStart.add(linkOffset, 'month')
  const linkTasks = linked && tasks.filter((t) => chainIds.has(t.id) || filtered.includes(t))
  const [displayStart, displayEnd] = linked
    ? period(linkedMonth ? linkStart : dayjs(selectedLink?.scheduledDate || undefined).add(linkOffset, 'week'), linkView)
    : [start, end]
  const firstDate = displayStart.format(DATE)
  const lastDate = displayEnd.format(DATE)
  const automatic = hasWeekendTask(linkTasks || filtered, firstDate, lastDate)
  const periodKey = firstDate + '/' + lastDate + '/' + automatic
  const weekend = weekendChoice?.key === periodKey ? weekendChoice.show : automatic
  let day = date
  if (!weekend && (grid || weekly) && (current.day() === 0 || current.day() === 6)) {
    const friday = current.startOf('week').add(4, 'day')
    day = (friday.isBefore(start, 'day') ? friday.add(3, 'day') : friday).format(DATE)
  }
  const selection = {
    day: !dayFocus ? null : day,
    taskId,
    createdId: created?.id,
  }
  const linkGrid =
    linked && !linkedMonth
      ? linkCalendar(linkTasks, links, selectedTaskId, linkOffset, weekend)
      : null
  function linkPeriod(task, scale) {
    const scheduled = dayjs(task?.scheduledDate || date)
    setLinkOffset(scale === 'month' ? scheduled.startOf('month').diff(linkMonthStart, 'month') : 0)
  }
  function chooseLinked(task) {
    if (task.id === selectedTaskId) {
      if (moving) team.close()
      leaveLinks()
      return
    }
    if (!hasLinks(task.id)) {
      leaveLinks()
      select({ day: task.scheduledDate, taskId: task.id })
      return
    }
    setSelectedTaskId(task.id)

    if (task.scheduledDate) linkPeriod(task, linkView)
  }
  const visible = filtered.filter(
    (t) =>
      t.scheduledDate && t.scheduledDate <= end.format(DATE) && taskEnd(t) >= start.format(DATE),
  )
  const focused = view === 'semester' && weekFocus
  const first = focused ? current.startOf('week') : start
  const last = focused ? current.endOf('week') : end
  const summary = periodTasks(filtered, first.format(DATE), last.format(DATE), weekend)
  const selectedTask =
    (projectScope ? filtered : summary).find((t) => t.id === taskId) ??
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
    if (!task || task.status === 'ARCHIVED' || task.canEdit === false || (team && !team.manage))
      return
    const start = dayjs(nextStart).format(DATE)
    const end = moving
      ? taskEnd({ ...task, scheduledDate: start })
      : dayjs(nextEnd).subtract(1, 'millisecond').format(DATE)
    if (end >= start && (start !== task.scheduledDate || end !== taskEnd(task))) {
      if (team && reportError(start)) return team.notify(reportError(start))
      if (team)
        return team.open('move', task, {
          date: start,
          duration: reschedule(task, start, end, moving).estimatedDurationDays,
        })
      setProposal({ task, start, end, moving })
    }
  }

  function backToProject() {
    if (linked) leaveLinks()
    setDayFocus(false)
    setWeekFocus(false)
    setTaskId(null)
    beforeTask.current = null
  }
  const projectTasks =
    projectScope && !dayFocus && !focused
      ? [...filtered].sort(
          (a, b) =>
            (a.scheduledDate || '9999').localeCompare(b.scheduledDate || '9999') ||
            a.name.localeCompare(b.name, 'fr'),
        )
      : null
  const sidebar = moving ? (
    <MovePanel key={team.panel.task.id} task={team.panel.task} done={go} />
  ) : !selectedTask && (team || projectScope || !dayFocus) ? (
    <TaskSummary
      projectScope={projectScope}
      createDay={dayFocus && createDay ? () => createDay(day) : null}
      showClose={!projectScope && grid && !dayFocus && team?.manage && !team.closed(date)}
      key={dayFocus ? day : 'summary'}
      tasks={dayFocus ? tasksOnDay(summary, day) : (projectTasks ?? summary)}
      period={
        dayFocus
          ? current.format('dddd D MMMM YYYY')
          : projectTasks
            ? projectScope.name
            : periodLabel(date, focused ? 'week' : view, first, last)
      }
      clearDay={dayFocus ? () => setDayFocus(false) : null}
      filtered={hasFilters}
      open={(task) => {
        beforeTask.current = null
        if (projectScope && task.scheduledDate && !summary.includes(task)) {
          setDate(task.scheduledDate)
        }
        if (hasLinks(task.id)) openLinks(task.id)
        else setTaskId(task.id)
      }}
      clearWeek={focused ? () => setWeekFocus(false) : null}
    />
  ) : (
    <PlanningDetail
      key={day + '-' + selectedTask?.id}
      pinned
      returnLabel={
        projectScope
          ? 'Retour aux tâches du projet'
          : selectedTask && dayFocus
            ? 'Revenir aux tâches du jour'
            : focused
              ? 'Revenir aux tâches de la semaine'
              : 'Revenir au récapitulatif'
      }
      day={day}
      task={selectedTask}
      tasks={summary}
      select={select}
      close={projectScope ? backToProject : selectedTask ? closeDetail : () => setDayFocus(false)}
      edit={openTask}
      filtered={hasFilters}
    />
  )
  return (
    <>
      <section
        className="planning-panel"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && (linked || selectedTask)) {
            if (moving) team.close()
            else if (linked) leaveLinks()
            else closeDetail()
          }
        }}
        aria-label={
          projectScope?.name ?? (experimental ? 'Planning expérimental' : 'Planning personnel')
        }
      >
        {linked && !linkedMonth && !projectScope && (
          <h2 className="dependency-heading">
            {experimental ? 'Planning expérimental' : 'Planning personnel'}
          </h2>
        )}
        <div className="planner-toolbar">
          <div className="period-group">
            <button
              className="icon-button"
              onClick={() => (linked ? setLinkOffset(linkOffset - 1) : shift(-1))}
              aria-label="Période précédente"
            >
              <ChevronLeft size={16} />
            </button>
            <h1 aria-live="polite">
              {linkedMonth
                ? linkStart.format('MMMM YYYY')
                : linked
                  ? periodLabel(date, 'week', linkGrid.days[0], linkGrid.days.at(-1))
                  : periodLabel(date, view, start, end)}
            </h1>
            <button
              className="icon-button"
              onClick={() => (linked ? setLinkOffset(linkOffset + 1) : shift(1))}
              aria-label="Période suivante"
            >
              <ChevronRight size={16} />
            </button>
            {created && (
              <span className="project-created" role="status">
                Tâche créée
              </span>
            )}
            {!linked && grid && team?.closed(date) && (
              <span className="exp-ok">Planning fermé</span>
            )}
          </div>
          <div className="segmented" aria-label="Échelle du planning">
            {Object.entries(VIEWS).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={(linked ? linkView : view) === value}
                onClick={() => {
                  if (linked && value !== 'semester') {
                    if (value !== linkView) {
                      setView(value)
                      setDate(selectedLink?.scheduledDate || date)
                      setDayFocus(false)
                      setWeekFocus(false)
                      setLinkView(value)
                      linkPeriod(selectedLink, value)
                    }
                    return
                  }
                  if (linked) leaveLinks()
                  if (value === view) return
                  team?.close()
                  setTaskId(null)
                  if (value !== 'week') setDate(dayjs().format(DATE))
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
        {!linked && team && <TeamTools reset={reset} />}
        <div
          className={team ? 'calendar-filters exp-filters' : 'calendar-filters'}
          onChange={() => {
            if (linked) return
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
          {!projectScope && (
            <>
              {' '}
              <label title={team ? undefined : 'Projets indisponibles dans l’API'}>
                Projet
                <select
                  disabled={!team}
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                >
                  <option value="">Tous les projets</option>
                  {team &&
                    [...new Set(tasks.map((t) => team.meta(t).project).filter(Boolean))].map(
                      (p) => <option key={p}>{p}</option>,
                    )}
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
            </>
          )}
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
                // Les tâches refusées ne sont pas sur la grille ; « À faire » ne concerne que la gestion.
                .filter(([k]) => (team ? !['REFUSED', 'TODO'].includes(k) : k !== 'REFUSED'))
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="button"
            onClick={
              linked
                ? () => {
                    setProject('')
                    setQuery('')
                    setStatus('')
                    setType('')
                    setPerson('')
                    setWeekendChoice(null)
                    setLinkOffset(0)
                  }
                : () => {
                    reset()
                    setWeekendChoice(null)
                  }
            }
          >
            Réinitialiser
          </button>

          <label className="weekend">
            <input
              type="checkbox"
              checked={weekend}
              onChange={(e) => {
                if (!linked && !e.target.checked && [0, 6].includes(current.day()))
                  setDayFocus(false)
                setWeekendChoice({ key: periodKey, show: e.target.checked })
              }}
            />
            Afficher le week-end
          </label>
        </div>
        {linked && (
          <LinkedTasks
            grid={linkGrid}
            tasks={tasks}
            selected={selectedLink}
            detail={selectedLink && <TaskInfo task={selectedLink} edit={openTask} />}
            movePanel={
              moving && (
                <MovePanel
                  key={team.panel.task.id}
                  task={team.panel.task}
                  done={(task) => {
                    leaveLinks()
                    go(task)
                  }}
                />
              )
            }
            links={links}
            weekend={weekend}
            returnLabel={
              projectScope
                ? 'Retour aux tâches du projet'
                : dayFocus
                  ? 'Revenir aux tâches du jour'
                  : focused
                    ? 'Revenir aux tâches de la semaine'
                    : 'Revenir au récapitulatif'
            }
            choose={chooseLinked}
            close={projectScope ? backToProject : leaveLinks}
          >
            {linkedMonth && (
              <MonthGrid
                start={linkStart}
                tasks={linkTasks}
                weekend={weekend}
                selection={{ taskId: selectedTaskId }}
                chainIds={chainIds}
                links={links}
                select={(next) => {
                  if (next.taskId != null) chooseLinked(tasks.find((t) => t.id === next.taskId))
                  else {
                    leaveLinks()
                    select(next)
                  }
                }}
              />
            )}
          </LinkedTasks>
        )}
        <div hidden={linked}>
          <div
            className={
              grid || weekly ? 'calendar-layout with-detail daily-layout' : 'calendar-layout'
            }
          >
            <div className="calendar-content">
              {weekly ? (
                <WeekGrid
                  start={start}
                  visible={visible}
                  weekend={weekend}
                  selection={selection}
                  select={select}
                  propose={projectScope || !onSave || (team && !team.manage) ? undefined : propose}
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
        </div>
      </section>
      {team && <TeamDialogs month={month} />}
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
