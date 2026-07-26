import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useEffect, useRef, useState } from 'react'
import {
  getDayActivities,
  moveActivity,
  reorderActivity,
} from '../api/activities'
import { getTripDays } from '../api/days'
import { ApiError } from '../api/client'
import type { Activity, DayWithDestination } from '../types/itinerary'
import { ActivityCardPreview } from './ActivityCard'
import { DaySection } from './DaySection'
import { LoadingIndicator } from './LoadingIndicator'

type ItineraryProps = {
  tripId: number
  selectedActivityId: number | null
  onSelectActivity: (activityId: number) => void
  onAddActivity: (dayId: number, dayLabel: string) => void
  /** Called after a successful reorder/move so details can refresh. */
  onActivitiesChanged?: () => void
  reloadToken?: number
}

type DayActivitiesState = {
  items: Activity[]
  loading: boolean
  error: string | null
}

type ActivitiesMap = Record<number, DayActivitiesState>

function cloneItems(map: ActivitiesMap): Record<number, Activity[]> {
  const next: Record<number, Activity[]> = {}
  for (const [dayId, state] of Object.entries(map)) {
    next[Number(dayId)] = state.items.map((activity) => ({ ...activity }))
  }
  return next
}

function findDayId(
  itemsByDay: Record<number, Activity[]>,
  activityId: UniqueIdentifier,
): number | null {
  const id = Number(activityId)
  for (const [dayId, items] of Object.entries(itemsByDay)) {
    if (items.some((activity) => activity.id === id)) {
      return Number(dayId)
    }
  }
  return null
}

function resolveDayId(
  overId: UniqueIdentifier,
  itemsByDay: Record<number, Activity[]>,
): number | null {
  const raw = String(overId)
  if (raw.startsWith('day-')) {
    return Number(raw.slice(4))
  }
  return findDayId(itemsByDay, overId)
}

function messageFromError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

export function Itinerary({
  tripId,
  selectedActivityId,
  onSelectActivity,
  onAddActivity,
  onActivitiesChanged,
  reloadToken = 0,
}: ItineraryProps) {
  const [days, setDays] = useState<DayWithDestination[]>([])
  const [daysLoading, setDaysLoading] = useState(true)
  const [daysError, setDaysError] = useState<string | null>(null)
  const [daysVersion, setDaysVersion] = useState(0)
  const [activitiesByDay, setActivitiesByDay] = useState<ActivitiesMap>({})

  const [dndError, setDndError] = useState<string | null>(null)
  const [dndBusy, setDndBusy] = useState(false)
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null)
  const [overDayId, setOverDayId] = useState<number | null>(null)

  const dragSnapshotRef = useRef<Record<number, Activity[]> | null>(null)
  const itemsRef = useRef<Record<number, Activity[]>>({})

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  )

  // Keep a flat items map in sync for DnD helpers
  useEffect(() => {
    const next: Record<number, Activity[]> = {}
    for (const [dayId, state] of Object.entries(activitiesByDay)) {
      next[Number(dayId)] = state.items
    }
    itemsRef.current = next
  }, [activitiesByDay])

  useEffect(() => {
    let cancelled = false

    async function loadDays() {
      setDaysLoading(true)
      setDaysError(null)

      try {
        const result = await getTripDays(tripId)
        if (cancelled) return
        setDays(result)
      } catch {
        if (cancelled) return
        setDays([])
        setDaysError('Unable to load itinerary days. Please try again.')
      } finally {
        if (!cancelled) setDaysLoading(false)
      }
    }

    void loadDays()
    return () => {
      cancelled = true
    }
  }, [tripId, daysVersion, reloadToken])

  useEffect(() => {
    if (days.length === 0) {
      setActivitiesByDay({})
      return
    }

    let cancelled = false

    async function loadActivities() {
      const initial: ActivitiesMap = {}
      for (const day of days) {
        initial[day.id] = {
          items: activitiesByDay[day.id]?.items ?? [],
          loading: true,
          error: null,
        }
      }
      setActivitiesByDay(initial)

      await Promise.all(
        days.map(async (day) => {
          try {
            const items = await getDayActivities(day.id)
            if (cancelled) return
            setActivitiesByDay((current) => ({
              ...current,
              [day.id]: { items, loading: false, error: null },
            }))
          } catch {
            if (cancelled) return
            setActivitiesByDay((current) => ({
              ...current,
              [day.id]: {
                items: [],
                loading: false,
                error: 'Unable to load activities. Please try again.',
              },
            }))
          }
        }),
      )
    }

    void loadActivities()
    return () => {
      cancelled = true
    }
    // Intentionally reload when days list or reloadToken changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, reloadToken])

  async function retryDay(dayId: number) {
    setActivitiesByDay((current) => ({
      ...current,
      [dayId]: {
        items: current[dayId]?.items ?? [],
        loading: true,
        error: null,
      },
    }))

    try {
      const items = await getDayActivities(dayId)
      setActivitiesByDay((current) => ({
        ...current,
        [dayId]: { items, loading: false, error: null },
      }))
    } catch {
      setActivitiesByDay((current) => ({
        ...current,
        [dayId]: {
          items: [],
          loading: false,
          error: 'Unable to load activities. Please try again.',
        },
      }))
    }
  }

  function setItemsByDay(nextItems: Record<number, Activity[]>) {
    setActivitiesByDay((current) => {
      const updated: ActivitiesMap = { ...current }
      for (const [dayId, items] of Object.entries(nextItems)) {
        const id = Number(dayId)
        updated[id] = {
          items,
          loading: current[id]?.loading ?? false,
          error: current[id]?.error ?? null,
        }
      }
      return updated
    })
    itemsRef.current = nextItems
  }

  function restoreSnapshot(snapshot: Record<number, Activity[]>) {
    setItemsByDay(snapshot)
  }

  function handleDragStart(event: DragStartEvent) {
    setDndError(null)
    const snapshot = cloneItems(activitiesByDay)
    dragSnapshotRef.current = snapshot
    itemsRef.current = snapshot

    const activity = event.active.data.current?.activity as Activity | undefined
    setActiveActivity(activity ?? null)
    setOverDayId(activity?.dayId ?? null)
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event
    if (!over) {
      setOverDayId(null)
      return
    }

    const items = itemsRef.current
    const activeId = Number(active.id)
    const sourceDayId = findDayId(items, activeId)
    const targetDayId = resolveDayId(over.id, items)
    setOverDayId(targetDayId)

    if (sourceDayId == null || targetDayId == null) return
    if (sourceDayId === targetDayId) return

    const sourceItems = items[sourceDayId] ?? []
    const targetItems = items[targetDayId] ?? []
    const activeIndex = sourceItems.findIndex((item) => item.id === activeId)
    if (activeIndex < 0) return

    const moving = sourceItems[activeIndex]
    if (!moving) return

    let insertIndex = targetItems.length
    const overRaw = String(over.id)
    if (!overRaw.startsWith('day-')) {
      const overIndex = targetItems.findIndex((item) => item.id === Number(over.id))
      if (overIndex >= 0) {
        insertIndex = overIndex
      }
    }

    const nextSource = sourceItems.filter((item) => item.id !== activeId)
    const nextTarget = [...targetItems]
    // If already present (shouldn't be), remove first
    const existingIndex = nextTarget.findIndex((item) => item.id === activeId)
    if (existingIndex >= 0) {
      nextTarget.splice(existingIndex, 1)
      if (existingIndex < insertIndex) insertIndex -= 1
    }
    nextTarget.splice(insertIndex, 0, { ...moving, dayId: targetDayId })

    const next = {
      ...items,
      [sourceDayId]: nextSource,
      [targetDayId]: nextTarget,
    }
    setItemsByDay(next)
  }

  function handleDragCancel() {
    setActiveActivity(null)
    setOverDayId(null)
    if (dragSnapshotRef.current) {
      restoreSnapshot(dragSnapshotRef.current)
      dragSnapshotRef.current = null
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveActivity(null)
    setOverDayId(null)

    const snapshot = dragSnapshotRef.current
    dragSnapshotRef.current = null

    if (!over || dndBusy || !snapshot) {
      if (snapshot) restoreSnapshot(snapshot)
      return
    }

    const activityId = Number(active.id)
    const items = { ...itemsRef.current }
    const originalDayId = findDayId(snapshot, activityId)
    let currentDayId = findDayId(items, activityId)
    const overDay = resolveDayId(over.id, items)

    if (originalDayId == null || currentDayId == null || overDay == null) {
      restoreSnapshot(snapshot)
      return
    }

    // Same-day reorder: apply arrayMove based on over target
    if (originalDayId === overDay && currentDayId === overDay) {
      const list = [...(items[overDay] ?? [])]
      const fromIndex = list.findIndex((item) => item.id === activityId)
      const overRaw = String(over.id)
      let toIndex = fromIndex
      if (!overRaw.startsWith('day-')) {
        toIndex = list.findIndex((item) => item.id === Number(over.id))
      }
      if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
        items[overDay] = arrayMove(list, fromIndex, toIndex).map(
          (item, index) => ({
            ...item,
            position: index + 1,
            dayId: overDay,
          }),
        )
        setItemsByDay(items)
      }
      currentDayId = overDay
    } else {
      // Ensure positions / dayId are consistent after cross-day preview
      items[currentDayId] = (items[currentDayId] ?? []).map((item, index) => ({
        ...item,
        position: index + 1,
        dayId: currentDayId!,
      }))
      for (const dayId of Object.keys(items).map(Number)) {
        if (dayId === currentDayId) continue
        items[dayId] = (items[dayId] ?? []).filter((item) => item.id !== activityId)
      }
      setItemsByDay(items)
    }

    const finalList = items[currentDayId] ?? []
    const newIndex = finalList.findIndex((item) => item.id === activityId)
    if (newIndex < 0) {
      restoreSnapshot(snapshot)
      return
    }

    const newPosition = newIndex + 1
    const originalList = snapshot[originalDayId] ?? []
    const originalIndex = originalList.findIndex((item) => item.id === activityId)
    const unchanged =
      originalDayId === currentDayId && originalIndex === newIndex

    if (unchanged) {
      return
    }

    setDndBusy(true)
    setDndError(null)

    try {
      if (originalDayId === currentDayId) {
        await reorderActivity(activityId, newPosition)
      } else {
        await moveActivity(activityId, currentDayId, newPosition)
      }

      // Sync from server for affected days
      const affected = new Set([originalDayId, currentDayId])
      await Promise.all(
        [...affected].map(async (dayId) => {
          try {
            const loaded = await getDayActivities(dayId)
            setActivitiesByDay((current) => ({
              ...current,
              [dayId]: { items: loaded, loading: false, error: null },
            }))
          } catch {
            // Keep optimistic state if refresh fails
          }
        }),
      )

      if (selectedActivityId === activityId) {
        onActivitiesChanged?.()
      }
    } catch (error) {
      restoreSnapshot(snapshot)
      setDndError(
        messageFromError(
          error,
          originalDayId === currentDayId
            ? 'Could not reorder the activity. The previous order was restored.'
            : 'Could not move the activity. The previous itinerary was restored.',
        ),
      )
    } finally {
      setDndBusy(false)
    }
  }

  if (daysLoading) {
    return (
      <section className="itinerary" aria-labelledby="itinerary-heading">
        <h2 id="itinerary-heading" className="trip-detail__section-title">
          Itinerary
        </h2>
        <LoadingIndicator label="Loading days…" />
      </section>
    )
  }

  if (daysError) {
    return (
      <section className="itinerary" aria-labelledby="itinerary-heading">
        <h2 id="itinerary-heading" className="trip-detail__section-title">
          Itinerary
        </h2>
        <div className="state-message state-message--error" role="alert">
          <p>{daysError}</p>
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setDaysVersion((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      </section>
    )
  }

  if (days.length === 0) {
    return (
      <section className="itinerary" aria-labelledby="itinerary-heading">
        <h2 id="itinerary-heading" className="trip-detail__section-title">
          Itinerary
        </h2>
        <p className="trip-detail__empty">No days planned for this trip yet.</p>
      </section>
    )
  }

  return (
    <section className="itinerary" aria-labelledby="itinerary-heading">
      <h2 id="itinerary-heading" className="trip-detail__section-title">
        Itinerary
      </h2>

      <p className="itinerary__hint">
        Use the drag handle on an activity to reorder it within a day or move it
        to another day.
      </p>

      {dndError && (
        <div
          className="state-message state-message--error itinerary__dnd-error"
          role="alert"
        >
          <p>{dndError}</p>
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setDndError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={(event) => {
          void handleDragEnd(event)
        }}
        onDragCancel={handleDragCancel}
      >
        <div className="itinerary__days">
          {days.map((day) => {
            const state = activitiesByDay[day.id] ?? {
              items: [],
              loading: true,
              error: null,
            }
            return (
              <DaySection
                key={day.id}
                day={day}
                activities={state.items}
                loading={state.loading}
                error={state.error}
                selectedActivityId={selectedActivityId}
                isDropTarget={overDayId === day.id && activeActivity != null}
                dragDisabled={dndBusy}
                onSelectActivity={onSelectActivity}
                onAddActivity={onAddActivity}
                onRetry={retryDay}
              />
            )
          })}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeActivity ? (
            <ActivityCardPreview activity={activeActivity} />
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  )
}
