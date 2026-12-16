import React, { useState, type FormEvent } from 'react'
import '../styles/projectCreate.css'
import {
  PROJECT_DESCRIPTION_REQUIRED,
  PROJECT_DURATION_INVALID,
  PROJECT_NAME_REQUIRED,
  PROJECT_START_DATE_REQUIRED,
} from '../services/project/project.constants.ts'
import { projectService } from '../services/project/project.service.ts'
import type { Project } from '../services/project/project.types.ts'

interface ProjectCreateProps {
  onCancel: () => void
  onCreated: (project: Project) => void
}

interface FormValues {
  name: string
  description: string
  startedDate: string
  duration: string
}

/** Message d'erreur de chaque champ (absent si le champ est correct) */
interface FieldErrors {
  name?: string
  description?: string
  startedDate?: string
  duration?: string
}

/** Vérifie le formulaire et renvoie les erreurs trouvées ({} si tout est bon). */
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.name.trim()) {
    errors.name = PROJECT_NAME_REQUIRED
  }
  if (!values.description.trim()) {
    errors.description = PROJECT_DESCRIPTION_REQUIRED
  }
  if (!values.startedDate) {
    errors.startedDate = PROJECT_START_DATE_REQUIRED
  }

  if (values.duration && Number(values.duration) <= 0) {
    errors.duration = PROJECT_DURATION_INVALID
  }
  return errors
}

/** Page « Créer un projet ». */
export function ProjectCreate({ onCancel, onCreated }: ProjectCreateProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    description: '',
    startedDate: '',
    duration: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({}) // erreurs sous chaque champ
  const [error, setError] = useState('') // erreur renvoyée par l'API
  const [saving, setSaving] = useState(false) // true pendant l'envoi : boutons désactivés

  /** Change un seul champ du formulaire et garde les autres. */
  function update(field: keyof FormValues, value: string) {
    setValues({ ...values, [field]: value })
  }

  async function submit(event: FormEvent) {
    event.preventDefault() // empêche le navigateur de recharger la page

    // 1. Vérifier les champs : on s'arrête s'il y a au moins une erreur
    const fieldErrors = validate(values)
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) {
      return
    }

    // 2. Envoyer le projet à l'API
    setSaving(true)
    setError('')
    try {
      const project = await projectService.create({
        name: values.name.trim(),
        description: values.description.trim(),
        startedDate: values.startedDate,
        estimatedDurationDays: values.duration ? Number(values.duration) : null, // vide → null
      })
      onCreated(project)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Créer un projet</h1>
          <p>Projets → Créer un projet</p>
        </div>
      </div>

      <form className="panel project-form" onSubmit={submit} noValidate>
        <h2>Informations du projet</h2>

        <div className="project-info" role="note">
          <strong>À la création</strong>
          <p>Le projet est créé avec le statut Actif.</p>
        </div>

        <label>
          Nom du projet *
          <input
            value={values.name}
            maxLength={255}
            onChange={(e) => update('name', e.target.value)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </label>

        <label>
          Description *
          <textarea
            value={values.description}
            onChange={(e) => update('description', e.target.value)}
          />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </label>

        <h2>Planification prévisionnelle</h2>

        <label>
          Date de début *
          <input
            type="date"
            value={values.startedDate}
            onChange={(e) => update('startedDate', e.target.value)}
          />
          {errors.startedDate && <span className="field-error">{errors.startedDate}</span>}
        </label>

        <label>
          Durée estimée en jours
          <input
            type="number"
            min="1"
            step="any"
            value={values.duration}
            onChange={(e) => update('duration', e.target.value)}
          />
          {errors.duration && <span className="field-error">{errors.duration}</span>}
        </label>

        <small>* Champs obligatoires</small>

        {error && (
          <div className="banner error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="button" onClick={onCancel} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? 'Création…' : 'Créer le projet'}
          </button>
        </div>
      </form>
    </>
  )
}
