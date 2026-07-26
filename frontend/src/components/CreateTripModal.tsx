import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { CreateTripInput } from '../types/trip'

type CreateTripModalProps = {
  open: boolean
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: CreateTripInput) => Promise<void>
}

type FormErrors = {
  name?: string
  startDate?: string
  endDate?: string
}

export function CreateTripModal({
  open,
  submitting,
  error,
  onClose,
  onSubmit,
}: CreateTripModalProps) {
  const titleId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [formErrors, setFormErrors] = useState<FormErrors>({})

  useEffect(() => {
    if (!open) {
      return
    }
    setName('')
    setDescription('')
    setStartDate('')
    setEndDate('')
    setFormErrors({})
    const timer = window.setTimeout(() => nameRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, submitting, onClose])

  if (!open) {
    return null
  }

  function validate(): FormErrors {
    const next: FormErrors = {}
    if (!name.trim()) {
      next.name = 'Trip name is required.'
    }
    if (!startDate) {
      next.startDate = 'Start date is required.'
    }
    if (!endDate) {
      next.endDate = 'End date is required.'
    }
    if (startDate && endDate && startDate > endDate) {
      next.endDate = 'End date must be on or after the start date.'
    }
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setFormErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    await onSubmit({
      name: name.trim(),
      description: description.trim(),
      startDate,
      endDate,
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={submitting ? undefined : onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <h2 id={titleId}>Create New Trip</h2>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
          >
            Close
          </button>
        </header>

        <form className="modal__form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="trip-name">Trip name</label>
            <input
              ref={nameRef}
              id="trip-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(formErrors.name)}
              aria-describedby={formErrors.name ? 'trip-name-error' : undefined}
            />
            {formErrors.name && (
              <p id="trip-name-error" className="form-field__error">
                {formErrors.name}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="trip-description">Description</label>
            <textarea
              id="trip-description"
              name="description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="trip-start-date">Start date</label>
              <input
                id="trip-start-date"
                name="startDate"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(formErrors.startDate)}
                aria-describedby={formErrors.startDate ? 'trip-start-error' : undefined}
              />
              {formErrors.startDate && (
                <p id="trip-start-error" className="form-field__error">
                  {formErrors.startDate}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="trip-end-date">End date</label>
              <input
                id="trip-end-date"
                name="endDate"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(formErrors.endDate)}
                aria-describedby={formErrors.endDate ? 'trip-end-error' : undefined}
              />
              {formErrors.endDate && (
                <p id="trip-end-error" className="form-field__error">
                  {formErrors.endDate}
                </p>
              )}
            </div>
          </div>

          {error && (
            <p className="form-banner form-banner--error" role="alert">
              {error}
            </p>
          )}

          <div className="modal__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Creating…' : 'Create Trip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
