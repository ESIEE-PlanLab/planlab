import React from 'react'
import dayjs from 'dayjs'
import { ArrowLeft, ChevronRight, LockKeyhole } from 'lucide-react'
import { taskEnd, taskType } from '../tasks.js'
import { number } from '../experimental.js'
import { Actions, useTeam } from './Team.jsx'
import { Status } from './Status.jsx'
import { PersonalCard, TaskGroups } from './TaskGroups.jsx'

const shortDate = (date) => dayjs(date).locale('fr').format('D MMM')

export function TaskSummary({
  tasks,
  period,
  open,
  filtered,
  clearWeek,
  clearDay,
  showClose,
  projectScope,
  createDay,
}) {
  const team = useTeam()
  const title = clearDay
    ? 'Tâches du jour'
    : clearWeek
      ? 'Tâches de la semaine'
      : projectScope
        ? 'Tâches du projet'
        : 'Récapitulatif des tâches'
  return (
    <aside className="semester-sidebar task-summary" aria-label={title}>
      <header className="task-hero">
        {(clearDay || clearWeek) && (
          <button type="button" className="detail-return" onClick={clearDay || clearWeek}>
            <ArrowLeft size={14} aria-hidden="true" />
            {projectScope ? 'Retour aux tâches du projet' : 'Revenir au récapitulatif'}
          </button>
        )}
        <span>{period}</span>
        <h2>
          {title} <span className="count">{tasks.length}</span>
        </h2>
      </header>
      <div className="semester-list">
        {createDay && (
          <button className="button primary" onClick={createDay}>
            Créer une tâche ce jour
          </button>
        )}
        {!tasks.length && (
          <p className="day-empty">
            {filtered
              ? 'Aucune tâche ne correspond aux filtres sélectionnés.'
              : clearDay
                ? 'Aucune tâche prévue ce jour-là.'
                : projectScope && !clearWeek
                  ? 'Aucune tâche dans ce projet.'
                  : 'Aucune tâche prévue sur cette période.'}
          </p>
        )}
        <TaskGroups tasks={tasks}>
          {(task) => {
            if (!team) return <PersonalCard key={task.id} task={task} onOpen={() => open(task)} />
            const end = taskEnd(task)
            return (
              <article className="summary-entry" key={task.id}>
                <button className="summary-open" onClick={() => open(task)}>
                  <span className="semester-meta">
                    <span>
                      {shortDate(task.scheduledDate)}
                      {end !== task.scheduledDate && ' – ' + shortDate(end)}
                    </span>
                    <Status task={task} />
                  </span>
                  <span className="day-entry-title">
                    {task.name}
                    <ChevronRight size={16} />
                  </span>
                  {team && <span>{team.meta(task).project || taskType(task)}</span>}
                  {task.estimatedDurationDays != null && (
                    <span>Durée estimée · {number(task.estimatedDurationDays)} j</span>
                  )}
                </button>
                {team?.manage && team.state(task) === 'CREATED' && <Actions task={task} compact />}
              </article>
            )
          }}
        </TaskGroups>
      </div>
      {showClose && (
        <footer className="summary-footer">
          <button
            type="button"
            className={team ? 'button primary' : 'button'}
            disabled={!team}
            title={!team ? 'Clôture indisponible dans le lot 1' : undefined}
            onClick={() => team.open('close')}
          >
            <LockKeyhole size={15} aria-hidden="true" />
            Fermer le planning
          </button>
        </footer>
      )}
    </aside>
  )
}
