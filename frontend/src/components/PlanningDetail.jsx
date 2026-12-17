import React, { useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  Users,
  Folder,
  Pencil,
  FlaskConical,
  ClipboardList,
  CalendarDays,
} from 'lucide-react'
import './taskDetail.css'
import { tasksOnDay, taskEnd, taskType } from '../tasks.js'
import { Status } from './Status.jsx'
import { PersonalCard, TaskGroups } from './TaskGroups.jsx'
import { Actions, useTeam, useProjectService } from './Team.jsx'
import { conflicts } from '../experimental.js'
import { PROJECT_UNAVAILABLE } from '../services/project/project.constants.ts'

function dateLabel(date, format) {
  const label = dayjs(date).locale('fr').format(format)
  return label[0].toUpperCase() + label.slice(1)
}

/**
 * Nom du projet de la tâche. L'API le donne dans la tâche (projectName) ; sinon, en démonstration,
 * il est chargé depuis le service des projets.
 */
function useProjectName(projectId, known) {
  const projectService = useProjectService()
  const [name, setName] = useState(known ?? '')

  useEffect(() => {
    if (known) {
      setName(known)
      return
    }
    if (projectId == null) {
      setName('')
      return
    }
    let current = true
    setName('Chargement…')
    projectService
      .get(projectId)
      .then((project) => current && setName(project.name))
      .catch(() => current && setName(PROJECT_UNAVAILABLE))
    return () => {
      current = false
    }
  }, [projectId, known, projectService])

  return name
}

export function TaskInfo({ task, edit }) {
  const team = useTeam()
  const end = taskEnd(task)
  const projectName = useProjectName(task.projectId, task.projectName)
  const TypeIcon = task.experimental ? FlaskConical : ClipboardList
  return (
    <article className="task-sheet">
      <header className="task-hero">
        <div className="task-category">
          <TypeIcon size={16} aria-hidden="true" />
          {taskType(task)}
          <Status task={task} />
        </div>
        <h3>{task.name}</h3>
      </header>
      <div className="task-body">
        {task.scheduledDate ? (
          <div className="task-period">
            <time dateTime={task.scheduledDate} className="date-stamp">
              <span>{dateLabel(task.scheduledDate, 'MMM').replace('.', '')}</span>
              <strong>{dateLabel(task.scheduledDate, 'D')}</strong>
            </time>
            <div>
              <small>{end === task.scheduledDate ? 'Date prévue' : 'Période prévue'}</small>
              <p>
                {end === task.scheduledDate
                  ? dateLabel(task.scheduledDate, 'dddd D MMMM YYYY')
                  : dateLabel(task.scheduledDate, 'D MMM YYYY') +
                    ' – ' +
                    dateLabel(end, 'D MMM YYYY')}
              </p>
            </div>
          </div>
        ) : (
          <p>À planifier</p>
        )}
        {task.description && <p className="task-description">{task.description}</p>}
        <dl>
          <div>
            <dt>
              <Folder size={16} />
              Projet
            </dt>
            {projectName ? (
              <dd>{projectName}</dd>
            ) : (
              <dd className="missing-project">{team?.meta(task).project || 'Non renseigné'}</dd>
            )}
          </div>
          <div>
            <dt>
              <Clock3 size={16} />
              Durée estimée
            </dt>
            <dd>
              {task.estimatedDurationDays == null
                ? 'Non renseignée'
                : task.estimatedDurationDays.toLocaleString('fr') + ' j'}
            </dd>
          </div>
          <div>
            <dt>
              <Users size={16} />
              Effectif minimum
            </dt>
            <dd>
              {task.minStaff} {task.minStaff === 1 ? 'personne' : 'personnes'}
            </dd>
          </div>
        </dl>
        {task.prerequisiteNames && (
          <>
            {task.experimental && <p>Équipement requis · {task.equipment || 'Non renseigné'}</p>}
            <p>
              {task.prerequisiteNames.length > 1 ? 'Tâches préalables' : 'Tâche préalable'} ·{' '}
              {task.prerequisiteNames.join(', ') || 'Aucune'}
            </p>
          </>
        )}
        {team?.meta(task).equipment && <p>Équipement · {team.meta(task).equipment}</p>}
        {team &&
          conflicts(task, team.active, team.data.details).map((w) => (
            <p className="exp-warning" key={w}>
              {w}
            </p>
          ))}
        <Actions task={task} />
        {/* TG_3, TE_4 : canEdit est calculé par l'application ; le responsable technique modifie
            les tâches expérimentales. Le serveur refuse (403) toute modification non autorisée. */}
        {edit && (team ? team.manage : task.canEdit !== false) && task.status !== 'ARCHIVED' && (
          <button className="button primary small" onClick={() => edit(task)}>
            <Pencil size={15} /> Modifier la tâche
          </button>
        )}
      </div>
    </article>
  )
}

export function PlanningDetail({
  day,
  task,
  tasks,
  select,
  close,
  edit,
  filtered,
  pinned = false,
  returnLabel,
}) {
  const heading = useRef(null)
  const team = useTeam()
  const daily = tasksOnDay(tasks, day)
  useEffect(() => {
    if (pinned) return
    heading.current.focus({ preventScroll: true })
    heading.current.closest('aside').scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [day, task?.id, pinned])
  return (
    <aside
      className={task ? 'planning-detail task-panel' : 'planning-detail day-panel'}
      aria-labelledby="detail-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      {(!pinned || task || returnLabel) && (
        <div className="detail-heading">
          {task && (
            <h2 id="detail-title" ref={heading} tabIndex={-1}>
              Détail de la tâche
            </h2>
          )}
          <button className="detail-return" onClick={close}>
            <ArrowLeft size={14} />
            {returnLabel ?? 'Revenir au planning'}
          </button>
        </div>
      )}
      {task ? (
        <>
          <TaskInfo task={task} edit={edit} />
          {!pinned && (
            <button className="day-link" onClick={() => select({ day })}>
              <CalendarDays size={16} />
              Voir les tâches du {dateLabel(day, 'D MMMM')}
              <ChevronRight size={16} />
            </button>
          )}
        </>
      ) : (
        <>
          <div className="task-hero day-hero">
            <time className="date-stamp" dateTime={day} aria-hidden="true">
              <span>{dateLabel(day, 'MMM').replace('.', '')}</span>
              <strong>{dateLabel(day, 'D')}</strong>
            </time>
            <h2
              id="detail-title"
              ref={heading}
              tabIndex={-1}
              aria-label={dateLabel(day, 'dddd D MMMM YYYY')}
            >
              {dateLabel(day, 'dddd')}
              <small>{dateLabel(day, 'MMMM YYYY')}</small>
            </h2>
          </div>
          <div className="day-list">
            <h3>
              Tâches du jour <span className="count">{daily.length}</span>
            </h3>
            {!daily.length && (
              <p role="status" className="day-empty">
                <CalendarDays size={24} aria-hidden="true" />
                {filtered
                  ? 'Aucune tâche ne correspond aux filtres pour cette journée.'
                  : 'Aucune tâche prévue ce jour-là.'}
              </p>
            )}
            <TaskGroups tasks={daily} Heading="h4">
              {(item) => (
                <React.Fragment key={item.id}>
                  <PersonalCard task={item} daily onOpen={() => select({ day, taskId: item.id })} />
                </React.Fragment>
              )}
            </TaskGroups>
          </div>
          {!team && (
            <section className="day-load">
              <Users size={17} aria-hidden="true" />
              <div>
                <h3>Charge de l’équipe</h3>
                <p>Mobilisation et capacité indisponibles. Surcharge indéterminée.</p>
              </div>
            </section>
          )}
        </>
      )}
    </aside>
  )
}
