import { useId, useRef } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatDuration, formatTime } from '../utils/dates'
import type { Activity } from '../types/itinerary'
import {
  ActivityHoverPopover,
  useActivityHover,
} from './ActivityHoverPopover'

type ActivityCardProps = {
  activity: Activity
  selected: boolean
  onSelect: (activityId: number) => void
  dragDisabled?: boolean
}

export function ActivityCard({
  activity,
  selected,
  onSelect,
  dragDisabled = false,
}: ActivityCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const tooltipId = useId()

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: activity.id,
    data: {
      type: 'activity',
      activity,
      dayId: activity.dayId,
    },
    disabled: dragDisabled,
  })

  const hoverDisabled = isDragging || dragDisabled
  const { open, scheduleShow, showNow, hide } = useActivityHover({
    disabled: hoverDisabled,
  })

  const description =
    activity.description.trim().length > 120
      ? `${activity.description.trim().slice(0, 117)}…`
      : activity.description.trim()

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const setRefs = (node: HTMLDivElement | null) => {
    cardRef.current = node
    setNodeRef(node)
  }

  return (
    <>
      <div
        ref={setRefs}
        style={style}
        className={[
          'activity-card',
          selected ? 'activity-card--selected' : '',
          isDragging ? 'activity-card--dragging' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onMouseEnter={() => {
          if (!hoverDisabled) scheduleShow()
        }}
        onMouseLeave={() => hide()}
      >
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="activity-card__handle"
          aria-label={`Drag ${activity.name}`}
          title="Drag to reorder or move"
          disabled={dragDisabled}
          {...attributes}
          {...listeners}
          onMouseEnter={() => hide()}
        >
          <span aria-hidden="true">⋮⋮</span>
        </button>

        <button
          type="button"
          className="activity-card__body"
          onClick={() => onSelect(activity.id)}
          onFocus={() => {
            if (!hoverDisabled) showNow()
          }}
          onBlur={() => hide()}
          aria-pressed={selected}
          aria-label={`Activity: ${activity.name}`}
          aria-describedby={open ? tooltipId : undefined}
        >
          <span className="activity-card__name">{activity.name}</span>
          <span className="activity-card__meta">
            {formatTime(activity.time)} · {formatDuration(activity.duration)}
          </span>
          {activity.location && (
            <span className="activity-card__location">
              Location: {activity.location}
            </span>
          )}
          {activity.category && (
            <span className="activity-card__category">
              Category: {activity.category}
            </span>
          )}
          {description && (
            <span className="activity-card__description">{description}</span>
          )}
        </button>
      </div>

      <ActivityHoverPopover
        activity={activity}
        anchorRef={cardRef}
        open={open && !isDragging}
        labelledById={tooltipId}
      />
    </>
  )
}

type ActivityCardPreviewProps = {
  activity: Activity
}

/** Non-interactive preview used in the drag overlay. */
export function ActivityCardPreview({ activity }: ActivityCardPreviewProps) {
  return (
    <div className="activity-card activity-card--overlay">
      <span className="activity-card__handle" aria-hidden="true">
        ⋮⋮
      </span>
      <div className="activity-card__body">
        <span className="activity-card__name">{activity.name}</span>
        <span className="activity-card__meta">
          {formatTime(activity.time)} · {formatDuration(activity.duration)}
        </span>
      </div>
    </div>
  )
}
