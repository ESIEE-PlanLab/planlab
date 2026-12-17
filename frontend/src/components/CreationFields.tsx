import React, { useId, useState, type ReactElement } from 'react'
import '../styles/projectCreate.css'

export function Field({
  label,
  error,
  children,
  required = true,
  wide = false,
}: {
  label: string
  error?: string
  children: ReactElement<any>
  required?: boolean
  wide?: boolean
}) {
  const id = useId()
  return (
    <label className={wide ? 'wide' : undefined}>
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      {React.cloneElement(children, {
        required,
        'aria-invalid': !!error,
        'aria-describedby': error ? id : undefined,
      })}
      {error && (
        <span className="field-error" role="alert" id={id}>
          {error}
        </span>
      )}
    </label>
  )
}

export function DateChoice({
  floating,
  onChange,
  project = false,
}: {
  floating: boolean
  onChange: (value: boolean) => void
  project?: boolean
}) {
  return (
    <fieldset className="wide date-choice">
      <legend>{project ? 'Type de date de début' : 'Type de date'} *</legend>
      <div>
        {[false, true].map((value) => (
          <button
            type="button"
            aria-pressed={floating === value}
            key={String(value)}
            onClick={() => onChange(value)}
          >
            {value ? (project ? 'Date flottante (flexible)' : 'Date flottante') : 'Date fixe'}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function useValidation(errors: Record<string, string>) {
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  return {
    error: (key: string) => (submitted || touched[key] ? errors[key] : undefined),
    blur: (key: string) => () => setTouched((prev) => ({ ...prev, [key]: true })),
    validate: () => {
      setSubmitted(true)
      return !Object.values(errors).some(Boolean)
    },
  }
}
export const invalidRange = 'Choisissez une date de fin égale ou postérieure à la date de début'
