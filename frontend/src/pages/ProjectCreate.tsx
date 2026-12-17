import React, { useState } from 'react'
import { Dialog } from '../components/Dialog.jsx'
import { DateChoice, Field, useValidation, invalidRange } from '../components/CreationFields.tsx'
import { projectService } from '../services/project/project.service.ts'
import { durationInDays, saveDates } from '../services/project/projectDates.ts'
import type { Project } from '../services/project/project.types.ts'
import {
  PROJECT_DESCRIPTION_REQUIRED,
  PROJECT_NAME_REQUIRED,
  PROJECT_DEADLINE_REQUIRED,
  PROJECT_DURATION_INVALID,
} from '../services/project/project.constants.ts'

interface ProjectCreateProps {
  service?: Pick<typeof projectService, 'create'>
  projects: Project[]
  onCancel: () => void
  onCreated: (project: Project, warning?: string) => void
}

export function ProjectCreate({
  service = projectService,
  projects,
  onCancel,
  onCreated,
}: ProjectCreateProps) {
  const [values, setValues] = useState({
    name: '',
    description: '',
    start: '',
    latest: '',
    deadline: '',
    duration: '',
  })
  const [floating, setFloating] = useState(false)
  const [months, setMonths] = useState(false)
  const { name, description, start, latest, deadline, duration } = values
  const days = durationInDays(start, Number(duration), months)
  const rangeError = floating && start && latest && latest < start ? invalidRange : ''
  const deadlineError =
    deadline && (deadline < start || (floating && deadline < latest))
      ? 'Choisissez une échéance égale ou postérieure au début du projet.'
      : ''
  const duplicate = projects.some(
    (p) => p.name.trim().toLocaleLowerCase('fr') === name.trim().toLocaleLowerCase('fr'),
  )
  const { error, blur, validate } = useValidation({
    name: !name.trim()
      ? PROJECT_NAME_REQUIRED
      : duplicate
        ? 'Un projet de ce nom existe déjà.'
        : '',
    description: description.trim() ? '' : PROJECT_DESCRIPTION_REQUIRED,
    start: start ? '' : 'Choisissez la date de début.',
    latest: floating && !latest ? 'Choisissez la date de début au plus tard.' : rangeError,
    deadline: deadline ? deadlineError : PROJECT_DEADLINE_REQUIRED,
    duration: !duration
      ? 'Renseignez la durée estimée.'
      : months && !Number.isInteger(Number(duration))
        ? 'Indiquez un nombre entier de mois.'
        : Number(duration) <= 0
          ? PROJECT_DURATION_INVALID
          : start && !days
            ? 'Vérifiez la durée.'
            : '',
  })
  function bind(key: keyof typeof values) {
    return {
      name: key,
      value: values[key],
      onBlur: blur(key),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues({ ...values, [key]: e.target.value }),
    }
  }
  async function submit() {
    if (!validate() || !days) return false
    const project = await service.create({
      name: name.trim(),
      description: description.trim(),
      startedDate: start,
      estimatedDurationDays: days,
    })
    let warning = ''
    try {
      saveDates(project, {
        latest: floating ? latest : '',
        deadline,
        months: months ? duration : '',
      })
    } catch {
      warning = 'Les dates complémentaires n’ont pas pu être enregistrées dans ce navigateur.'
    }
    onCreated(project, warning)
    return true
  }
  return (
    <Dialog
      creation
      title="Créer un projet"
      onSave={submit}
      onClose={onCancel}
      submitLabel="Créer le projet"
      submitDisabled={!!(rangeError || deadlineError)}
    >
      <section className="creation-section">
        <h3>Informations du projet</h3>
        <Field wide label="Nom du projet" error={error('name')}>
          <input {...bind('name')} maxLength={255} />
        </Field>
        <Field wide label="Description" error={error('description')}>
          <textarea {...bind('description')} rows={2} />
        </Field>
      </section>
      <section className="creation-section">
        <h3>Planification prévisionnelle</h3>
        <DateChoice project floating={floating} onChange={setFloating} />
        {floating && (
          <small className="wide">
            Choisissez une fenêtre dans laquelle le projet peut démarrer.
          </small>
        )}
        <Field
          wide={!floating}
          label={floating ? 'Début au plus tôt' : 'Date de début'}
          error={error('start')}
        >
          <input type="date" {...bind('start')} />
        </Field>
        {floating && (
          <Field label="Début au plus tard" error={rangeError || error('latest')}>
            <input type="date" min={start} {...bind('latest')} />
          </Field>
        )}
        <Field label="Échéance" error={deadlineError || error('deadline')}>
          <input type="date" min={floating ? latest || start : start} {...bind('deadline')} />
        </Field>
        <div className="duration-unit">
          <Field label="Durée estimée" error={error('duration')}>
            <input type="number" step={months ? 1 : 'any'} {...bind('duration')} />
          </Field>
          <Field label="Unité">
            <select
              value={months ? 'months' : 'days'}
              onChange={(e) => setMonths(e.target.value === 'months')}
            >
              <option value="days">Jours</option>
              <option value="months">Mois</option>
            </select>
          </Field>
        </div>
        <small className="wide">
          Le serveur conserve {floating ? 'le début au plus tôt' : 'la date de début'} et la durée
          en jours{months && days ? ' (' + days + ' j)' : ''}.{' '}
          {floating ? 'Le début au plus tard et l’échéance restent' : 'L’échéance reste'} dans ce
          navigateur.
        </small>
      </section>
    </Dialog>
  )
}
