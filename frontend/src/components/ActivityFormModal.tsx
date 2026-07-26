import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Activity, ActivityInput } from '../types/itinerary'

type ActivityFormModalProps = {
  open: boolean
  mode: 'create' | 'edit'
  dayLabel?: string
  initial?: Partial<Activity> | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: ActivityInput) => Promise<void>
}

type FormErrors = {
  name?: string
  time?: string
  duration?: string
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

export function ActivityFormModal({
  open,
  mode,
  dayLabel,
  initial,
  submitting,
  error,
  onClose,
  onSubmit,
}: ActivityFormModalProps) {
  const titleId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [duration, setDuration] = useState('')
  const [category, setCategory] = useState('')
  const [notes, setNotes] = useState('')
  const [formErrors, setFormErrors] = useState<FormErrors>({})

  useEffect(() => {
    if (!open) return
    setName(initial?.name ?? '')
    setDescription(initial?.description ?? '')
    setTime(initial?.time ?? '')
    setLocation(initial?.location ?? '')
    setDuration(
      initial?.duration != null && initial.duration > 0
        ? String(initial.duration)
        : '',
    )
    setCategory(initial?.category ?? '')
    setNotes(initial?.notes ?? '')
    setFormErrors({})
    const timer = window.setTimeout(() => nameRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, submitting, onClose])

  if (!open) return null

  function validate(): FormErrors {
    const next: FormErrors = {}
    if (!name.trim()) {
      next.name = 'Activity name is required.'
    }
    if (time.trim() && !TIME_RE.test(time.trim())) {
      next.time = 'Time must be in HH:MM format.'
    }
    if (duration.trim()) {
      const value = Number(duration)
      if (!Number.isInteger(value) || value < 0) {
        next.duration = 'Duration must be a non-negative whole number of minutes.'
      }
    }
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setFormErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    await onSubmit({
      name: name.trim(),
      description: description.trim(),
      time: time.trim(),
      location: location.trim(),
      duration: duration.trim() ? Number(duration) : 0,
      category: category.trim(),
      notes: notes.trim(),
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={submitting ? undefined : onClose}>
      <div
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <div>
            <h2 id={titleId}>{mode === 'create' ? 'Add Activity' : 'Edit Activity'}</h2>
            {dayLabel && <p className="modal__subtitle">{dayLabel}</p>}
          </div>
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
            <label htmlFor="activity-name">Activity name</label>
            <input
              ref={nameRef}
              id="activity-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(formErrors.name)}
            />
            {formErrors.name && <p className="form-field__error">{formErrors.name}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="activity-description">Description</label>
            <textarea
              id="activity-description"
              name="description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="activity-time">Time</label>
              <input
                id="activity-time"
                name="time"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(formErrors.time)}
              />
              {formErrors.time && <p className="form-field__error">{formErrors.time}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="activity-duration">Duration (minutes)</label>
              <input
                id="activity-duration"
                name="duration"
                type="number"
                min={0}
                step={1}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(formErrors.duration)}
              />
              {formErrors.duration && (
                <p className="form-field__error">{formErrors.duration}</p>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="activity-location">Location</label>
            <input
              id="activity-location"
              name="location"
              type="text"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="activity-category">Category</label>
            <input
              id="activity-category"
              name="category"
              type="text"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              disabled={submitting}
              placeholder="e.g. sightseeing, food, museum"
            />
          </div>

          <div className="form-field">
            <label htmlFor="activity-notes">Notes</label>
            <textarea
              id="activity-notes"
              name="notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={submitting}
            />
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
              {submitting
                ? mode === 'create'
                  ? 'Creating…'
                  : 'Saving…'
                : mode === 'create'
                  ? 'Create Activity'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
