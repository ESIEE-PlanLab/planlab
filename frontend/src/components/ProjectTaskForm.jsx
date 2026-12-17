import React, { useState } from 'react'
import { Dialog } from './Dialog.jsx'
import { linkErrors } from '../linkedTasks.js'
import { DateChoice, Field, useValidation, invalidRange } from './CreationFields.tsx'

export function TaskForm({
  task,
  date = '',
  projectScope,
  prerequisites = [],
  allowExperimental,
  onSave,
  onClose,
}) {
  const [experimental, setExperimental] = useState(!!task.experimental && !!allowExperimental)
  const [floating, setFloating] = useState(false)
  const [values, setValues] = useState({
    name: '',
    description: '',
    activityType: '',
    staff: '1',
    duration: '',
    start: date,
    end: date,
    equipment: '',
  })
  const [links, setLinks] = useState([])
  const { name, description, activityType, staff, duration, start, end, equipment } = values
  const rangeError = floating && start && end && end < start ? invalidRange : ''
  const errors = {
    name: name.trim() ? '' : 'Renseignez l’intitulé de la tâche.',
    description: description.trim() ? '' : 'Renseignez la description.',
    activityType: activityType.trim() ? '' : 'Précisez le type d’activité.',
    staff:
      Number.isInteger(+staff) && +staff > 0 && +staff <= 2147483647
        ? ''
        : 'Indiquez un nombre entier de personnes supérieur à zéro.',
    duration:
      (!duration && !experimental) || Number(duration) > 0
        ? ''
        : 'Indiquez une durée supérieure à zéro.',
    start: start
      ? ''
      : floating
        ? 'Choisissez une date de début.'
        : 'Choisissez une date d’intervention.',
    end: floating && !end ? 'Choisissez une date de fin.' : rangeError,
  }
  for (const link of links) {
    if (
      !link.flexible &&
      (!link.gap || !Number.isInteger(+link.gap) || +link.gap < 0 || +link.gap > 2147483647)
    )
      errors['gap' + link.taskId] = 'Indiquez un délai entier positif ou nul.'
  }
  const constraints = links.map(({ taskId, flexible, gap }) => ({
    taskId,
    direction: 'BEFORE',
    flexible,
    gapDays: flexible ? null : Number(gap),
  }))
  const linkError = start && links.length && !links.some((l) => errors['gap' + l.taskId])
    ? linkErrors({ scheduledDate: start, links: constraints }, prerequisites).join(' ')
    : ''
  if (linkError) errors.start = linkError
  const { error, blur, validate } = useValidation(errors)
  function bind(key) {
    return {
      name: key,
      value: values[key],
      onBlur: blur(key),
      onChange: (e) => setValues({ ...values, [key]: e.target.value }),
    }
  }
  function changeLink(id, changes) {
    setLinks(links.map((link) => (link.taskId === id ? { ...link, ...changes } : link)))
  }
  async function submit() {
    if (!validate()) return false
    await onSave(
      task,
      {
        name: name.trim(),
        description: description.trim(),
        activityType: activityType.trim(),
        experimental,
        projectId: projectScope.id,
        status: 'CREATED',
        minStaff: Number(staff),
        estimatedDurationDays: duration ? Number(duration) : null,
        dateFlexible: floating,
        scheduledDate: start,
        latestDate: floating ? end : null,
        links: constraints,
      },
      experimental ? equipment.trim() : '',
    )
  }
  const available = prerequisites.filter((p) => !links.some((l) => l.taskId === p.id))
  const activities = [
    ...new Set(
      prerequisites
        .filter((p) => p.experimental === experimental)
        .map((p) => p.activityType)
        .filter(Boolean),
    ),
  ]
  const equipmentNames = [...new Set(prerequisites.map((p) => p.equipment).filter(Boolean))]
  return (
    <Dialog
      creation
      title="Créer une tâche"
      onClose={onClose}
      onSave={submit}
      submitLabel="Enregistrer la tâche"
      submitDisabled={!!rangeError || !!linkError}
    >
      {allowExperimental && (
        <div className="project-task-kind" role="group" aria-label="Type de tâche">
          <button
            type="button"
            aria-pressed={!experimental}
            onClick={() => {
              setExperimental(false)
              setFloating(false)
            }}
          >
            Gestion
          </button>
          <button type="button" aria-pressed={experimental} onClick={() => setExperimental(true)}>
            Expérimentale
          </button>
        </div>
      )}
      <section className="creation-section">
        <h3>Informations de la tâche</h3>
        <Field label="Intitulé" error={error('name')}>
          <input maxLength={255} {...bind('name')} />
        </Field>
        <Field label="Projet">
          <input readOnly value={projectScope.name} />
        </Field>
        <Field label="Durée estimée en jours" required={experimental} error={error('duration')}>
          <input type="number" step="any" min="0" {...bind('duration')} />
        </Field>
        <Field label="Effectif minimum requis en personnes" error={error('staff')}>
          <input type="number" min="1" {...bind('staff')} />
        </Field>
        <Field wide label="Type d’activité" error={error('activityType')}>
          <input list="project-activities" maxLength={32} {...bind('activityType')} />
        </Field>
        <datalist id="project-activities">
          {activities.map((a) => (
            <option key={a} value={a} />
          ))}
        </datalist>
        <Field wide label="Description" error={error('description')}>
          <textarea rows={2} {...bind('description')} />
        </Field>
      </section>
      <section className="creation-section">
        <h3>Planification</h3>
        {experimental && <DateChoice floating={floating} onChange={setFloating} />}
        <Field
          label={floating ? 'Du' : 'Date de l’intervention'}
          wide={!floating}
          error={linkError || error('start')}
        >
          <input type="date" {...bind('start')} />
        </Field>
        {floating && (
          <Field label="Au" error={rangeError || error('end')}>
            <input type="date" min={start} {...bind('end')} />
          </Field>
        )}
        {experimental && (
          <>
            <Field wide label="Équipement requis" required={false}>
              <input list="project-equipment" {...bind('equipment')} />
            </Field>
            <datalist id="project-equipment">
              {equipmentNames.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <small className="wide">Équipement enregistré uniquement dans ce navigateur.</small>
          </>
        )}
      </section>
      <section className="creation-section">
        <h3>Dépendances</h3>
        {links.map(({ taskId, flexible, gap }) => (
          <div key={taskId} className="wide dependency-row">
            <Field label="Tâche préalable" required={false}>
              <select
                value={taskId}
                onChange={(e) => changeLink(taskId, { taskId: Number(e.target.value) })}
              >
                {prerequisites
                  .filter((p) => p.id === taskId || available.includes(p))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Contrainte">
              <select
                value={flexible ? 'flexible' : 'fixed'}
                onChange={(e) => changeLink(taskId, { flexible: e.target.value === 'flexible' })}
              >
                <option value="flexible">Ordre uniquement</option>
                <option value="fixed">Délai fixe après la tâche</option>
              </select>
            </Field>
            {!flexible && (
              <Field label="Délai en jours" error={error('gap' + taskId)}>
                <input
                  type="number"
                  min="0"
                  value={gap}
                  onBlur={blur('gap' + taskId)}
                  onChange={(e) => changeLink(taskId, { gap: e.target.value })}
                />
              </Field>
            )}
            <button
              type="button"
              className="text-button"
              onClick={() => setLinks(links.filter((l) => l.taskId !== taskId))}
            >
              Retirer
            </button>
          </div>
        ))}
        {(!links.length || available.length > 0) && (
          <Field
            wide
            label={links.length ? 'Ajouter une tâche préalable' : 'Tâche préalable'}
            required={false}
          >
            <select
              value=""
              disabled={!available.length}
              onChange={(e) => {
                if (e.target.value)
                  setLinks([...links, { taskId: Number(e.target.value), flexible: true, gap: '' }])
              }}
            >
              <option value="">{available.length ? 'Aucune' : 'Aucune tâche disponible'}</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </section>
    </Dialog>
  )
}
