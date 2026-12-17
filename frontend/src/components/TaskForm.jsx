import React, { useEffect, useState } from 'react'
import { Dialog } from './Dialog.jsx'
import { useTeam, useProjectService } from './Team.jsx'
import { conflicts, wouldCycle } from '../experimental.js'
import { TASK_PROJECT_REQUIRED } from '../services/project/project.constants.ts'
import { STATUSES, PLANNING_STATUSES, displayStatus } from '../tasks.js'

export function TaskForm({ task, date, onSave, onClose }) {
  const locked = task.status === 'ARCHIVED'
  const team = useTeam()
  const projectService = useProjectService()
  const info = team?.meta(task) ?? {}
  const [planned, setPlanned] = useState(task.scheduledDate ?? date ?? '')
  const [experimental, setExperimental] = useState(!!task.experimental)
  const [floating, setFloating] = useState(false)
  const [from, setFrom] = useState(planned)
  const [to, setTo] = useState(planned)
  // null tant que la liste des projets n'est pas chargée
  const [projects, setProjects] = useState(null)

  useEffect(() => {
    projectService
      .getAll()
      .then(setProjects)
      .catch(() => setProjects([]))
  }, [])

  // Projets proposés : les projets actifs, plus le projet actuel de la tâche
  const choices = (projects ?? []).filter(
    (project) => project.status === 'ACTIVE' || project.id === task.projectId,
  )
  // Seule une tâche expérimentale est validée ou refusée (TE_3).
  const statusChoices = Object.keys(STATUSES).filter(
    (v) => experimental || !['VALIDATED', 'REFUSED'].includes(v),
  )

  async function submit(values) {
    const name = values.name.trim()
    if (!name) throw new Error('Saisissez un nom.')
    if (!values.projectId) throw new Error(TASK_PROJECT_REQUIRED)
    // Date flottante : début au plus tôt et au plus tard, gardés par le serveur (dateFlexible).
    // En modification, une fenêtre existante est gardée tant que la date reste dedans.
    const scheduledDate = (floating ? values.from : values.date) || null
    const keepWindow =
      !floating &&
      !!task.dateFlexible &&
      !!scheduledDate &&
      (!task.latestDate || task.latestDate >= scheduledDate)
    const fields = {
      name,
      description: values.description.trim(),
      activityType: values.activityType.trim(),
      experimental: !!team || values.type === 'experimental',
      scheduledDate,
      dateFlexible: floating || keepWindow,
      latestDate: floating ? values.to || null : keepWindow ? task.latestDate : null,
      estimatedDurationDays: values.duration ? Number(values.duration) : null,
      minStaff: Number(values.staff),
      status: floating ? 'CREATED' : values.status,
      projectId: Number(values.projectId),
    }
    if (fields.estimatedDurationDays === 0) throw new Error('La durée doit être positive.')
    const params = team && {
      project: choices.find((p) => p.id === fields.projectId)?.name ?? '',
      equipment: values.equipment,
      previous: Number(values.previous) || null,
      from: values.from,
      to: values.to,
    }
    if (team) {
      if (values.from && values.to && values.to < values.from)
        throw Error('La fin de la fenêtre doit suivre son début.')
      if (wouldCycle(team.data.details, task.id, params.previous))
        throw Error('Cette liaison créerait un cycle.')
      const details = { ...team.data.details, [task.id ?? 'new']: params }
      const warnings = conflicts({ ...task, ...fields, id: task.id ?? 'new' }, team.active, details)
      if (warnings.length) throw Error(warnings.join(' '))
    }
    if (
      fields.status === 'ARCHIVED' &&
      !window.confirm('Après archivage, la tâche ne sera plus modifiable. Continuer ?')
    )
      throw new Error('Archivage annulé.')
    const saved = await (team ? team.save : onSave)(task, fields)
    if (team && Object.keys(params).some((key) => (params[key] || '') !== (info[key] || ''))) {
      try {
        team.change(saved, params, 'Paramètres de ' + saved.name)
      } catch {
        team.notify(
          'Intervention enregistrée. Les paramètres locaux n’ont pas pu être enregistrés.',
        )
      }
    }
  }
  return (
    <Dialog
      title={
        locked
          ? 'Tâche archivée'
          : task.id
            ? 'Modifier la tâche'
            : team
              ? 'Nouvelle tâche expérimentale'
              : 'Nouvelle tâche'
      }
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
        Type d’activité{!locked && ' *'}
        <input
          name="activityType"
          disabled={locked}
          required
          maxLength={32}
          defaultValue={task.activityType ?? ''}
        />
      </label>
      <label>
        Description{!locked && ' *'}
        <textarea
          required
          name="description"
          disabled={locked}
          defaultValue={task.description ?? ''}
        />
      </label>
      <div className="date-fields">
        <label>
          Type
          <select
            name="type"
            disabled={locked || !!team}
            value={experimental ? 'experimental' : 'management'}
            onChange={(event) => setExperimental(event.target.value === 'experimental')}
          >
            <option value="experimental">Expérimentale</option>
            <option value="management">Gestion</option>
          </select>
        </label>
        {!floating && (
          <label>
            Statut
            <select name="status" disabled={locked} defaultValue={task.status ?? 'CREATED'}>
              {statusChoices.map((v) => (
                <option key={v} value={v}>
                  {PLANNING_STATUSES[displayStatus({ status: v, experimental })]}
                </option>
              ))}
            </select>
          </label>
        )}
        {team && !task.id && (
          <label>
            Planification
            <select
              value={floating ? 'floating' : 'fixed'}
              onChange={(e) => setFloating(e.target.value === 'floating')}
            >
              <option value="fixed">Date fixe</option>
              <option value="floating">Date flottante</option>
            </select>
          </label>
        )}
        {!floating ? (
          <label>
            Date prévue
            <input
              type="date"
              disabled={locked}
              name="date"
              value={planned}
              onChange={(e) => setPlanned(e.target.value)}
            />
          </label>
        ) : (
          <>
            <label>
              Du *
              <input
                required
                type="date"
                name="from"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              Au *
              <input
                required
                type="date"
                name="to"
                min={from}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
              {from && to && to < from && (
                <small role="alert">
                  Choisissez une date de fin égale ou postérieure à la date de début.
                </small>
              )}
            </label>
          </>
        )}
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
      {team?.closed(floating ? from : planned) && (
        <p className="status-CREATED">
          Planning fermé. Toute nouvelle intervention sera signalée localement.
        </p>
      )}
      {team && !locked && (
        <>
          <small>
            {team.local
              ? 'Simulation locale. La tâche reste sur ce navigateur.'
              : 'La tâche est enregistrée sur le serveur. Les paramètres ci-dessous restent sur ce navigateur.'}
          </small>
          <label>
            Équipement requis
            <input name="equipment" defaultValue={info.equipment} />
          </label>
          <label>
            Tâche préalable
            <select name="previous" defaultValue={info.previous ?? ''}>
              <option value="">Aucune</option>
              {team.tasks
                .filter(
                  (t) =>
                    t.id !== task.id && (team.state(t) !== 'REFUSED' || t.id === info.previous),
                )
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </label>
          {task.id && (
            <div className="date-fields">
              <label>
                Début au plus tôt
                <input type="date" name="from" defaultValue={info.from} />
              </label>
              <label>
                Début au plus tard
                <input type="date" name="to" defaultValue={info.to} />
              </label>
            </div>
          )}
          {floating && (
            <small>
              La fenêtre reste locale. La demande en attente se trouve dans « Demandes » jusqu’au
              choix du créneau.
            </small>
          )}
        </>
      )}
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
