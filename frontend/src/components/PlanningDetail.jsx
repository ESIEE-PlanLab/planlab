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
import { PROJECT_UNAVAILABLE } from '../services/project/project.constants.ts'
import { projectService } from '../services/project/project.service.ts'

function dateLabel(date, format) {
  const label = dayjs(date).locale('fr').format(format)
  return label[0].toUpperCase() + label.slice(1)
}

/** Nom du projet de la tâche, chargé depuis l'API (la tâche ne contient que son id). */
function useProjectName(projectId) {
  const [name, setName] = useState('')

  useEffect(() => {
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
  }, [projectId])

  return name
}

function TaskInfo({ task, edit }) {
  const end = taskEnd(task)
  const projectName = useProjectName(task.projectId)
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
              <dd className="missing-project">Non renseigné</dd>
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
        {task.status !== 'ARCHIVED' && (
          <button className="button primary small" onClick={() => edit(task)}>
            <Pencil size={15} /> Modifier la tâche
          </button>
        )}
      </div>
    </article>
  )
}

export function PlanningDetail({ day, task, tasks, select, close, edit, filtered }) {
  const heading = useRef(null)
  const daily = tasksOnDay(tasks, day)
  useEffect(() => {
    heading.current.focus({ preventScroll: true })
    heading.current.closest('aside').scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [day, task?.id])
  return (
    <aside
      className={task ? 'planning-detail task-panel' : 'planning-detail day-panel'}
      aria-labelledby="detail-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <div className="detail-heading">
        {task && (
          <h2 id="detail-title" ref={heading} tabIndex={-1}>
            Détail de la tâche
          </h2>
        )}
        <button className="detail-return" onClick={close}>
          <ArrowLeft size={14} />
          Revenir au planning
        </button>
      </div>
      {task ? (
        <>
          <TaskInfo task={task} edit={edit} />
          <button className="day-link" onClick={() => select({ day })}>
            <CalendarDays size={16} />
            Voir les tâches du {dateLabel(day, 'D MMMM')}
            <ChevronRight size={16} />
          </button>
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
            {daily.map((item) => (
              <button
                key={item.id}
                className="day-entry"
                onClick={() => select({ day, taskId: item.id })}
              >
                <span className="task-category">
                  {item.experimental ? <FlaskConical size={16} /> : <ClipboardList size={16} />}
                  {taskType(item)}
                  <Status task={item} />
                </span>
                <span className="day-entry-title">
                  {item.name}
                  <ChevronRight size={17} />
                </span>
                <span className="staff">
                  <Users size={16} /> Effectif minimum{' '}
                  <strong>
                    {item.minStaff} {item.minStaff === 1 ? 'personne' : 'personnes'}
                  </strong>
                </span>
              </button>
            ))}
          </div>
          <section className="day-load">
            <Users size={17} aria-hidden="true" />
            <div>
              <h3>Charge de l’équipe</h3>
              <p>Mobilisation et capacité indisponibles. Surcharge indéterminée.</p>
            </div>
          </section>
        </>
      )}
    </aside>
  )
}
