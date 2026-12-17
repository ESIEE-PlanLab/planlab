import React, { useState, useEffect } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { Planning } from './Planning.jsx'
import { TaskForm } from '../components/ProjectTaskForm.jsx'
import { readDates } from '../services/project/projectDates.ts'
import dayjs from 'dayjs'
import { projectAccess, roleNames } from '../services/project/projectAccess.ts'
import { PROJECT_STATUSES } from '../services/project/project.constants.ts'
import { dependencies } from '../linkedTasks.js'

export function ProjectCalendar({ project, tasks, save, back }) {
  const dates = readDates(project)
  const access = projectAccess(project)
  const [form, setForm] = useState(null)
  const [created, setCreated] = useState(null)
  const [warning, setWarning] = useState('')
  const scoped = tasks.filter((t) => t.projectId === project.id)
  const edges = dependencies(scoped)
  const items = scoped.map((t) => ({
    ...t,
    prerequisiteNames: edges
      .filter((e) => e.to === t.id)
      .map((e) => scoped.find((p) => p.id === e.from)?.name),
    equipment: t.equipment || readEquipment(project.id, t.id),
  }))
  useEffect(() => {
    if (!created) return
    const timeout = setTimeout(() => setCreated(null), 3000)
    return () => clearTimeout(timeout)
  }, [created])
  function start(date) {
    if (access.management) setForm({ date })
  }
  async function submit(task, fields, equipment) {
    if (
      fields.projectId !== project.id ||
      !(fields.experimental ? access.experimental : access.management)
    )
      throw Error('Création non autorisée.')
    const saved = await save(task, fields)
    setWarning('')
    if (equipment) {
      try {
        localStorage.setItem(equipmentKey(project.id, saved.id), equipment)
      } catch {
        setWarning('Tâche créée. Le navigateur n’a pas pu conserver l’équipement.')
      }
    }
    setCreated(saved)
  }
  return (
    <div className="project-calendar">
      <button className="text-button project-back" onClick={back}>
        <ArrowLeft size={16} /> Retour aux projets
      </button>
      <div className="page-heading">
        <div>
          <h1>{project.name}</h1>
          <p>
            <span className={'status status-' + project.status}>
              {PROJECT_STATUSES[project.status]}
            </span>{' '}
            · {project.role ? roleNames[project.role] : 'Rôle non renseigné'}
            {!access.management && ' · Lecture seule'}
          </p>
          {dates && (
            <p className="project-dates">
              Début {dates.latest ? 'entre le ' : 'le '}
              {dayjs(project.startedDate).format('DD/MM/YYYY')}
              {dates.latest && ' et le ' + dayjs(dates.latest).format('DD/MM/YYYY')} · Échéance le{' '}
              {dayjs(dates.deadline).format('DD/MM/YYYY')}
              {dates.months && ' · ' + dates.months + ' mois'}
            </p>
          )}
        </div>
        <div className="project-actions">
          {access.management && (
            <button className="button primary" aria-haspopup="dialog" onClick={() => start()}>
              <Plus size={16} />
              Créer une tâche
            </button>
          )}
        </div>
      </div>
      {warning && <p role="alert">{warning}</p>}
      <Planning
        tasks={items}
        projectScope={project}
        created={created}
        createDay={access.management ? start : undefined}
      />
      {form && (
        <TaskForm
          task={{ experimental: access.experimental, projectId: project.id }}
          date={form.date}
          onSave={submit}
          onClose={() => setForm(null)}
          projectScope={project}
          prerequisites={items}
          allowExperimental={access.experimental}
        />
      )}
    </div>
  )
}
const equipmentKey = (project, id) => 'planlab.equipment.' + project + '.' + id
function readEquipment(project, id) {
  try {
    return localStorage.getItem(equipmentKey(project, id))
  } catch {
    return null
  }
}
