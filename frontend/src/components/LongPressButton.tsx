import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'

const DEFAULT_DURATION_MS = 1000
const MOVE_CANCEL_PX = 10

type LongPressButtonProps = {
  children: ReactNode
  className?: string
  disabled?: boolean
  durationMs?: number
  ariaLabel?: string
  title?: string
  onLongPress: () => void
}

/**
 * Activates `onLongPress` only after the pointer is held for `durationMs`.
 * A normal click / early release / significant move cancels without firing.
 */
export function LongPressButton({
  children,
  className = '',
  disabled = false,
  durationMs = DEFAULT_DURATION_MS,
  ariaLabel,
  title,
  onLongPress,
}: LongPressButtonProps) {
  const [progress, setProgress] = useState(0)
  const [pressing, setPressing] = useState(false)

  const startRef = useRef<{ x: number; y: number; at: number } | null>(null)
  const frameRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const onLongPressRef = useRef(onLongPress)
  onLongPressRef.current = onLongPress

  function clearAnimation() {
    if (frameRef.current != null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }

  function resetPress() {
    clearAnimation()
    startRef.current = null
    completedRef.current = false
    setPressing(false)
    setProgress(0)
  }

  function completePress() {
    if (completedRef.current) return
    completedRef.current = true
    clearAnimation()
    setProgress(1)
    setPressing(false)
    startRef.current = null
    onLongPressRef.current()
    // Clear the fill on the next frame so the dialog can open cleanly.
    frameRef.current = window.requestAnimationFrame(() => {
      setProgress(0)
      completedRef.current = false
      frameRef.current = null
    })
  }

  function tick() {
    const start = startRef.current
    if (!start || completedRef.current) return

    const elapsed = performance.now() - start.at
    const next = Math.min(1, elapsed / durationMs)
    setProgress(next)

    if (next >= 1) {
      completePress()
      return
    }

    frameRef.current = window.requestAnimationFrame(tick)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (disabled || event.button !== 0) return

    event.preventDefault()
    completedRef.current = false
    startRef.current = {
      x: event.clientX,
      y: event.clientY,
      at: performance.now(),
    }
    setPressing(true)
    setProgress(0)
    event.currentTarget.setPointerCapture(event.pointerId)
    clearAnimation()
    frameRef.current = window.requestAnimationFrame(tick)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = startRef.current
    if (!start || completedRef.current) return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (dx * dx + dy * dy > MOVE_CANCEL_PX * MOVE_CANCEL_PX) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      resetPress()
    }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (!completedRef.current) {
      resetPress()
    }
  }

  useEffect(() => {
    return () => clearAnimation()
  }, [])

  const style = {
    ['--long-press-progress' as string]: String(progress),
  } as CSSProperties

  return (
    <button
      type="button"
      className={[
        'long-press-button',
        pressing ? 'long-press-button--pressing' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={(event) => {
        // Block the normal click path — only long press opens delete confirm.
        event.preventDefault()
        event.stopPropagation()
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span
        className="long-press-button__progress"
        aria-hidden="true"
      />
      <span className="long-press-button__label">{children}</span>
    </button>
  )
}
