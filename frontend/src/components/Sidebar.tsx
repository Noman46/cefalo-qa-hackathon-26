import { formatDateRange } from '../utils/dates'
import type { Trip } from '../types/trip'
import { LoadingIndicator } from './LoadingIndicator'

type SidebarProps = {
  trips: Trip[]
  destinationCounts: Record<number, number>
  selectedTripId: number | null
  loading: boolean
  error: string | null
  onSelectTrip: (tripId: number) => void
  onCreateTrip: () => void
  onRetry: () => void
}

export function Sidebar({
  trips,
  destinationCounts,
  selectedTripId,
  loading,
  error,
  onSelectTrip,
  onCreateTrip,
  onRetry,
}: SidebarProps) {
  return (
    <div className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
            <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" />
            <path
              d="M8 18c3-6 13-10 16-4M10 12l4 8 3-4 5 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div>
          <p className="sidebar__app-name">Travel Planner</p>
          <p className="sidebar__tagline">Plan trips with clarity</p>
        </div>
      </div>

      <div className="sidebar__section-header">
        <h2 className="sidebar__section-title">My Trips</h2>
        <button type="button" className="btn btn--primary btn--small" onClick={onCreateTrip}>
          Create New Trip
        </button>
      </div>

      <div className="sidebar__trips">
        {loading && <LoadingIndicator label="Loading trips…" />}

        {!loading && error && (
          <div className="state-message state-message--error" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn--secondary btn--small" onClick={onRetry}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && trips.length === 0 && (
          <div className="state-message">
            <p>No trips yet. Create your first trip to get started.</p>
            <button type="button" className="btn btn--primary btn--small" onClick={onCreateTrip}>
              Create New Trip
            </button>
          </div>
        )}

        {!loading && !error && trips.length > 0 && (
          <ul className="trip-list" aria-label="Available trips">
            {trips.map((trip) => {
              const isActive = trip.id === selectedTripId
              const destinationCount = destinationCounts[trip.id]
              return (
                <li key={trip.id}>
                  <button
                    type="button"
                    className={`trip-list__item${isActive ? ' trip-list__item--active' : ''}`}
                    onClick={() => onSelectTrip(trip.id)}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className="trip-list__name">{trip.name}</span>
                    <span className="trip-list__dates">
                      {formatDateRange(trip.startDate, trip.endDate)}
                    </span>
                    {destinationCount !== undefined && (
                      <span className="trip-list__meta">
                        {destinationCount}{' '}
                        {destinationCount === 1 ? 'destination' : 'destinations'}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
