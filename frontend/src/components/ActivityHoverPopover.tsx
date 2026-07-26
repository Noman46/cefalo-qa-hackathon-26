import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { formatDuration } from '../utils/dates'
import type { Activity } from '../types/itinerary'

const SHOW_DELAY_MS = 400
const VIEWPORT_PAD = 12
const POPOVER_WIDTH = 280

type ActivityHoverPopoverProps = {
  activity: Activity
  anchorRef: React.RefObject<HTMLElement | null>
  open: boolean
  labelledById: string
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function ActivityHoverPopover({
  activity,
  anchorRef,
  open,
  labelledById,
}: ActivityHoverPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0, ready: false })

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current
    const popover = popoverRef.current
    if (!anchor || !popover) return

    const rect = anchor.getBoundingClientRect()
    const popoverHeight = popover.offsetHeight
    const maxLeft = window.innerWidth - POPOVER_WIDTH - VIEWPORT_PAD
    const maxTop = window.innerHeight - popoverHeight - VIEWPORT_PAD

    // Prefer to the right of the card; fall back to the left, then clamp.
    let left = rect.right + 10
    if (left > maxLeft) {
      left = rect.left - POPOVER_WIDTH - 10
    }
    left = clamp(left, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxLeft))

    let top = rect.top
    if (top > maxTop) {
      top = maxTop
    }
    top = clamp(top, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxTop))

    setPosition({ top, left, ready: true })
  }, [anchorRef])

  useLayoutEffect(() => {
    if (!open) {
      setPosition((current) =>
        current.ready ? { ...current, ready: false } : current,
      )
      return
    }
    updatePosition()
  }, [open, activity.id, updatePosition])

  useEffect(() => {
    if (!open) return

    function onReposition() {
      updatePosition()
    }

    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    return () => {
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    }
  }, [open, updatePosition])

  if (!open || typeof document === 'undefined') return null

  const description = activity.description.trim()
  const location = activity.location.trim()
  const category = activity.category.trim()
  const notes = activity.notes.trim()

  return createPortal(
    <div
      ref={popoverRef}
      id={labelledById}
      className="activity-hover-popover"
      role="tooltip"
      style={{
        top: position.top,
        left: position.left,
        width: POPOVER_WIDTH,
        visibility: position.ready ? 'visible' : 'hidden',
      }}
    >
      <p className="activity-hover-popover__name">{activity.name}</p>

      <dl className="activity-hover-popover__meta">
        <div>
          <dt>Duration</dt>
          <dd>{formatDuration(activity.duration)}</dd>
        </div>
        {location && (
          <div>
            <dt>Location</dt>
            <dd>{location}</dd>
          </div>
        )}
        {category && (
          <div>
            <dt>Category</dt>
            <dd>{category}</dd>
          </div>
        )}
      </dl>

      <div className="activity-hover-popover__block">
        <h4>Description</h4>
        <p>{description || 'No description provided.'}</p>
      </div>

      {notes && (
        <div className="activity-hover-popover__block">
          <h4>Notes</h4>
          <p>{notes}</p>
        </div>
      )}
    </div>,
    document.body,
  )
}

type UseActivityHoverOptions = {
  disabled?: boolean
}

/** Delayed hover / keyboard-focus open state for activity popovers. */
export function useActivityHover({ disabled = false }: UseActivityHoverOptions = {}) {
  const [open, setOpen] = useState(false)
  const timerRef = useRef<number | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const hide = useCallback(() => {
    clearTimer()
    setOpen(false)
  }, [clearTimer])

  const scheduleShow = useCallback(() => {
    if (disabled) return
    clearTimer()
    timerRef.current = window.setTimeout(() => {
      setOpen(true)
      timerRef.current = null
    }, SHOW_DELAY_MS)
  }, [clearTimer, disabled])

  const showNow = useCallback(() => {
    if (disabled) return
    clearTimer()
    setOpen(true)
  }, [clearTimer, disabled])

  useEffect(() => {
    if (disabled) hide()
  }, [disabled, hide])

  useEffect(() => () => clearTimer(), [clearTimer])

  return { open, scheduleShow, showNow, hide }
}
