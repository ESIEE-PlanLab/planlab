import React, { useEffect, useState } from 'react'
import { Dialog } from './Dialog.jsx'
import { TASK_PROJECT_REQUIRED } from '../services/project/project.constants.ts'
import { projectService } from '../services/project/project.service.ts'
import { STATUSES, PLANNING_STATUSES, displayStatus } from '../tasks.js'

export function TaskForm({ task, date, onSave, onClose }) {
  const locked = task.status === 'ARCHIVED'
  const [experimental, setExperimental] = useState(!!task.experimental)
  // null tant que la liste des projets n'est pas chargée
  const [projects, setProjects] = useState(null)

  useEffect(() => {
    projectService
      .getAll()
      .then(setProjects)
      .catch(() => setProjects([]))
  }, [])

  // Projets proposés : les projets actifs (CDCF UC21), plus le projet actuel de la tâche
  const choices = (projects ?? []).filter(
    (project) => project.status === 'ACTIVE' || project.id === task.projectId,
  )

  function submit(values) {
    const name = values.name.trim()
    if (!name) throw new Error('Saisissez un nom.')
    if (!values.projectId) throw new Error(TASK_PROJECT_REQUIRED)
    const fields = {
      name,
      description: values.description || null,
      experimental: values.type === 'experimental',
      scheduledDate: values.date || null,
      estimatedDurationDays: values.duration ? Number(values.duration) : null,
      minStaff: Number(values.staff),
      status: values.status,
      projectId: Number(values.projectId),
    }
    if (fields.estimatedDurationDays === 0) throw new Error('La durée doit être positive.')
    if (
      fields.status === 'ARCHIVED' &&
      !window.confirm('Après archivage, la tâche ne sera plus modifiable. Continuer ?')
    )
      throw new Error('Archivage annulé.')
    return onSave(task, fields)
  }
  return (
    <Dialog
      title={locked ? 'Tâche archivée' : task.id ? 'Modifier la tâche' : 'Nouvelle tâche'}
      onClose={onClose}
      onSave={locked ? null : submit}
      submitLabel={task.id ? 'Enregistrer les modifications' : 'Créer la tâche'}
    >
      {!locked && <small>* Champs obligatoires</small>}
      <label>
        Nom de la tâche{!locked && ' *'}
        <input name="name" disabled={locked} required maxLength={255} defaultValue={task.name} />
      </label>
      <label>
        Projet{!locked && ' *'}
        {projects === null ? (
          <small>Chargement des projets…</small>
        ) : (
          // Affiché seulement une fois les projets chargés : defaultValue n'est lu qu'au premier affichage
          <select name="projectId" disabled={locked} defaultValue={task.projectId ?? ''}>
            <option value="">Choisir un projet</option>
            {choices.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        )}
      </label>
      <label>
        Description
        <textarea name="description" disabled={locked} defaultValue={task.description ?? ''} />
      </label>
      <div className="date-fields">
        <label>
          Type
          <select
            name="type"
            disabled={locked}
            value={experimental ? 'experimental' : 'management'}
            onChange={(event) => setExperimental(event.target.value === 'experimental')}
          >
            <option value="experimental">Expérimentale</option>
            <option value="management">Gestion</option>
          </select>
        </label>
        <label>
          Statut
          <select name="status" disabled={locked} defaultValue={task.status ?? 'CREATED'}>
            {Object.keys(STATUSES).map((v) => (
              <option key={v} value={v}>
                {PLANNING_STATUSES[displayStatus({ status: v, experimental })]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date prévue
          <input
            type="date"
            disabled={locked}
            name="date"
            defaultValue={task.scheduledDate ?? date ?? ''}
          />
        </label>
        <label>
          Durée estimée (jours)
          <input
            type="number"
            disabled={locked}
            name="duration"
            min="0"
            step="any"
            defaultValue={task.estimatedDurationDays ?? ''}
          />
        </label>
      </div>
      <small>
        Sans date, la tâche reste à planifier. Le planning affiche des journées entières, au minimum
        une journée.
      </small>
      <label>
        Effectif minimum (personnes){!locked && ' *'}
        <input
          type="number"
          required
          disabled={locked}
          min="1"
          name="staff"
          defaultValue={task.minStaff ?? 1}
        />
      </label>
    </Dialog>
  )
}
