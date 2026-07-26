import {
  formatDuration,
  formatLongDate,
  formatTime,
} from '../utils/dates'
import type { ActivityDetails } from '../types/itinerary'
import { LoadingIndicator } from './LoadingIndicator'
import { LongPressButton } from './LongPressButton'

type DetailsPanelProps = {
  activity: ActivityDetails | null
  loading: boolean
  error: string | null
  onEdit: () => void
  onDelete: () => void
  onRetry: () => void
}

export function DetailsPanel({
  activity,
  loading,
  error,
  onEdit,
  onDelete,
  onRetry,
}: DetailsPanelProps) {
  return (
    <div className="details-panel">
      <h2 className="details-panel__title">Details</h2>

      {loading && <LoadingIndicator label="Loading activity…" />}

      {!loading && error && (
        <div className="state-message state-message--error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--secondary btn--small" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && !activity && (
        <p className="details-panel__placeholder">Select an activity to view details.</p>
      )}

      {!loading && !error && activity && (
        <div className="activity-details">
          <h3 className="activity-details__name">{activity.name}</h3>

          <dl className="activity-details__list">
            {activity.destination && (
              <div className="activity-details__row">
                <dt>Destination</dt>
                <dd>
                  {activity.destination.city}, {activity.destination.country}
                </dd>
              </div>
            )}
            <div className="activity-details__row">
              <dt>Day</dt>
              <dd>
                Day {activity.day.dayNumber} · {formatLongDate(activity.day.date)}
              </dd>
            </div>
            <div className="activity-details__row">
              <dt>Time</dt>
              <dd>{formatTime(activity.time)}</dd>
            </div>
            <div className="activity-details__row">
              <dt>Duration</dt>
              <dd>{formatDuration(activity.duration)}</dd>
            </div>
            {activity.location && (
              <div className="activity-details__row">
                <dt>Location</dt>
                <dd>{activity.location}</dd>
              </div>
            )}
            {activity.category && (
              <div className="activity-details__row">
                <dt>Category</dt>
                <dd>{activity.category}</dd>
              </div>
            )}
          </dl>

          <div className="activity-details__block">
            <h4>Description</h4>
            <p>{activity.description || 'No description provided.'}</p>
          </div>

          <div className="activity-details__block">
            <h4>Notes</h4>
            <p>{activity.notes || 'No notes.'}</p>
          </div>

          <div className="activity-details__actions">
            <button type="button" className="btn btn--secondary btn--small" onClick={onEdit}>
              Edit
            </button>
            <LongPressButton
              className="btn btn--danger btn--small"
              ariaLabel={`Hold to delete ${activity.name}`}
              title="Press and hold for 1 second to delete"
              onLongPress={onDelete}
            >
              Delete
            </LongPressButton>
          </div>
          <p className="activity-details__delete-hint">
            Press and hold Delete for about 1 second, then confirm.
          </p>
        </div>
      )}
    </div>
  )
}
