import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import './AppLayout.css'

type AppLayoutProps = {
  sidebar: ReactNode
  details: ReactNode
  children?: ReactNode
}

const STORAGE_KEY = 'travel-planner.detailsPanelWidth'
const DEFAULT_WIDTH = 280
const MIN_WIDTH = 240
const MAX_WIDTH = 480
const KEYBOARD_STEP = 16

function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))
}

function readStoredWidth(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw == null) return DEFAULT_WIDTH
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return DEFAULT_WIDTH
    return clampWidth(parsed)
  } catch {
    return DEFAULT_WIDTH
  }
}

function persistWidth(width: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(width))
  } catch {
    // localStorage may be unavailable; in-memory width still works for the session.
  }
}

/**
 * Three-panel shell:
 * - Left sidebar (trips)
 * - Main content
 * - Right details panel (horizontally resizable)
 */
export function AppLayout({ sidebar, details, children }: AppLayoutProps) {
  const [detailsWidth, setDetailsWidth] = useState(() =>
    typeof window !== 'undefined' ? readStoredWidth() : DEFAULT_WIDTH,
  )
  const [isResizing, setIsResizing] = useState(false)
  const widthRef = useRef(detailsWidth)
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null)
  const handleId = useId()

  useEffect(() => {
    widthRef.current = detailsWidth
  }, [detailsWidth])

  function finishResize() {
    if (!dragRef.current) return
    dragRef.current = null
    setIsResizing(false)
    persistWidth(widthRef.current)
    document.body.classList.remove('is-resizing-details')
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()

    dragRef.current = {
      startX: event.clientX,
      startWidth: widthRef.current,
    }
    setIsResizing(true)
    document.body.classList.add('is-resizing-details')
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return

    // Left edge: drag left → wider, drag right → narrower.
    const nextWidth = clampWidth(drag.startWidth - (event.clientX - drag.startX))
    widthRef.current = nextWidth
    setDetailsWidth(nextWidth)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    finishResize()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    let next: number | null = null

    if (event.key === 'ArrowLeft') {
      next = clampWidth(widthRef.current + KEYBOARD_STEP)
    } else if (event.key === 'ArrowRight') {
      next = clampWidth(widthRef.current - KEYBOARD_STEP)
    } else if (event.key === 'Home') {
      next = MAX_WIDTH
    } else if (event.key === 'End') {
      next = MIN_WIDTH
    }

    if (next == null) return
    event.preventDefault()
    widthRef.current = next
    setDetailsWidth(next)
    persistWidth(next)
  }

  useEffect(() => {
    return () => {
      document.body.classList.remove('is-resizing-details')
    }
  }, [])

  return (
    <div
      className={`app-layout${isResizing ? ' app-layout--resizing' : ''}`}
      style={{ ['--details-width' as string]: `${detailsWidth}px` }}
    >
      <aside className="app-layout__sidebar" aria-label="Trip navigation">
        {sidebar}
      </aside>

      <main className="app-layout__main" aria-label="Trip details">
        {children}
      </main>

      <div
        id={handleId}
        className="app-layout__resize-handle"
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={detailsWidth}
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MAX_WIDTH}
        aria-label="Resize activity details panel"
        aria-controls="app-layout-details"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <span className="app-layout__resize-handle-bar" aria-hidden="true" />
      </div>

      <aside
        id="app-layout-details"
        className="app-layout__details"
        aria-label="Activity details"
      >
        {details}
      </aside>
    </div>
  )
}
