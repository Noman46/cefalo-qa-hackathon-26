import { formatDate, formatDateRange } from '../utils/dates'
import type { TripWithDestinations } from '../types/trip'
import { Itinerary } from './Itinerary'
import { LoadingIndicator } from './LoadingIndicator'

type TripDetailProps = {
  trip: TripWithDestinations | null
  loading: boolean
  error: string | null
  hasTrips: boolean
  selectedActivityId: number | null
  itineraryReloadToken: number
  onCreateTrip: () => void
  onRetry: () => void
  onEditTrip: () => void
  onSelectActivity: (activityId: number) => void
  onAddActivity: (dayId: number, dayLabel: string) => void
  onActivitiesChanged?: () => void
}

export function TripDetail({
  trip,
  loading,
  error,
  hasTrips,
  selectedActivityId,
  itineraryReloadToken,
  onCreateTrip,
  onRetry,
  onEditTrip,
  onSelectActivity,
  onAddActivity,
  onActivitiesChanged,
}: TripDetailProps) {
  if (loading) {
    return (
      <div className="trip-detail trip-detail--centered">
        <LoadingIndicator label="Loading trip…" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="trip-detail trip-detail--centered">
        <div className="state-message state-message--error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!trip) {
    return (
      <div className="trip-detail trip-detail--centered">
        <div className="state-message">
          {hasTrips ? (
            <p>Select a trip from the sidebar to view its details.</p>
          ) : (
            <>
              <p>No trips yet. Create your first trip to get started.</p>
              <button type="button" className="btn btn--primary" onClick={onCreateTrip}>
                Create New Trip
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  const destinationCount = trip.destinations.length

  return (
    <div className="trip-detail">
      <header className="trip-detail__header">
        <div className="trip-detail__heading">
          <h1 className="trip-detail__title">{trip.name}</h1>
          <p className="trip-detail__description">
            {trip.description || 'No description provided.'}
          </p>
          <div className="trip-detail__meta">
            <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {destinationCount} {destinationCount === 1 ? 'destination' : 'destinations'}
            </span>
          </div>
        </div>
        <button type="button" className="btn btn--secondary" onClick={onEditTrip}>
          Edit Trip
        </button>
      </header>

      <section className="trip-detail__section" aria-labelledby="destinations-heading">
        <h2 id="destinations-heading" className="trip-detail__section-title">
          Destinations
        </h2>

        {destinationCount === 0 ? (
          <p className="trip-detail__empty">No destinations added to this trip yet.</p>
        ) : (
          <ul className="destination-list">
            {trip.destinations.map((destination) => (
              <li key={destination.id} className="destination-list__item">
                <div>
                  <p className="destination-list__city">{destination.city}</p>
                  <p className="destination-list__country">{destination.country}</p>
                </div>
                <p className="destination-list__dates">
                  {formatDate(destination.startDate)} – {formatDate(destination.endDate)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Itinerary
        tripId={trip.id}
        selectedActivityId={selectedActivityId}
        onSelectActivity={onSelectActivity}
        onAddActivity={onAddActivity}
        onActivitiesChanged={onActivitiesChanged}
        reloadToken={itineraryReloadToken}
      />
    </div>
  )
}
