import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { formatLongDate } from '../utils/dates'
import type { Activity, DayWithDestination } from '../types/itinerary'
import { ActivityCard } from './ActivityCard'
import { LoadingIndicator } from './LoadingIndicator'

type DaySectionProps = {
  day: DayWithDestination
  activities: Activity[]
  loading: boolean
  error: string | null
  selectedActivityId: number | null
  isDropTarget: boolean
  dragDisabled?: boolean
  onSelectActivity: (activityId: number) => void
  onAddActivity: (dayId: number, dayLabel: string) => void
  onRetry: (dayId: number) => void
}

export function DaySection({
  day,
  activities,
  loading,
  error,
  selectedActivityId,
  isDropTarget,
  dragDisabled = false,
  onSelectActivity,
  onAddActivity,
  onRetry,
}: DaySectionProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${day.id}`,
    data: {
      type: 'day',
      dayId: day.id,
    },
  })

  const destinationLabel = day.destination
    ? `${day.destination.city}, ${day.destination.country}`
    : null
  const dayLabel = `Day ${day.dayNumber} · ${formatLongDate(day.date)}`
  const highlight = isDropTarget || isOver

  return (
    <section
      className={`day-section${highlight ? ' day-section--drop-target' : ''}`}
      aria-labelledby={`day-${day.id}-heading`}
    >
      <header className="day-section__header">
        <div>
          <p className="day-section__number">Day {day.dayNumber}</p>
          <h3 id={`day-${day.id}-heading`} className="day-section__date">
            {formatLongDate(day.date)}
          </h3>
          {day.title && <p className="day-section__title">{day.title}</p>}
          {destinationLabel && (
            <p className="day-section__destination">{destinationLabel}</p>
          )}
        </div>
        <button
          type="button"
          className="btn btn--secondary btn--small"
          onClick={() => onAddActivity(day.id, dayLabel)}
        >
          Add Activity
        </button>
      </header>

      <div className="day-section__body" ref={setNodeRef}>
        {loading && <LoadingIndicator label="Loading activities…" />}

        {!loading && error && (
          <div className="state-message state-message--error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={() => onRetry(day.id)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <SortableContext
            id={`day-${day.id}`}
            items={activities.map((activity) => activity.id)}
            strategy={verticalListSortingStrategy}
          >
            {activities.length === 0 ? (
              <div className="state-message state-message--dropzone">
                <p>No activities planned for this day.</p>
                <p className="state-message__hint">
                  Drop an activity here, or add one.
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--small"
                  onClick={() => onAddActivity(day.id, dayLabel)}
                >
                  Add Activity
                </button>
              </div>
            ) : (
              <ul
                className="activity-list"
                aria-label={`Activities for day ${day.dayNumber}`}
              >
                {activities.map((activity) => (
                  <li key={activity.id}>
                    <ActivityCard
                      activity={activity}
                      selected={activity.id === selectedActivityId}
                      onSelect={onSelectActivity}
                      dragDisabled={dragDisabled}
                    />
                  </li>
                ))}
              </ul>
            )}
          </SortableContext>
        )}
      </div>
    </section>
  )
}
