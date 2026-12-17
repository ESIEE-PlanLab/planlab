import React, { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
export function Dialog({
  title,
  onClose,
  onSave,
  submitLabel = 'Enregistrer',
  creation = false,
  submitDisabled = false,
  children,
}) {
  const ref = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (saving || submitDisabled || !onSave) return
    setSaving(true)
    setError('')
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget))
      if ((await onSave(values)) === false) {
        requestAnimationFrame(() => ref.current?.querySelector('[aria-invalid="true"]')?.focus())
        return
      }
      onClose()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={ref}
      className={creation ? 'dialog creation-dialog' : 'dialog'}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <form onSubmit={submit} noValidate={creation}>
        <header className="dialog-header">
          <div>
            <h2>{title}</h2>
            {creation && <small>* Champs obligatoires</small>}
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </header>
        <div className="dialog-body">
          {children}
          {error && (
            <p className="error-banner banner" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="dialog-actions">
          <button type="button" className="button" disabled={saving} onClick={onClose}>
            {onSave ? 'Annuler' : 'Fermer'}
          </button>
          {onSave && (
            <button className="button primary" disabled={saving || submitDisabled}>
              {saving ? 'Enregistrement…' : submitLabel}
            </button>
          )}
        </footer>
      </form>
    </dialog>
  )
}
