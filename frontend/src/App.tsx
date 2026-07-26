import { useEffect, useState } from 'react'
import { ApiError } from './api/client'
import {
  createActivity,
  deleteActivity,
  getActivity,
  updateActivity,
} from './api/activities'
import { createTrip, getTrip, getTrips } from './api/trips'
import { ActivityFormModal } from './components/ActivityFormModal'
import { AppLayout } from './components/AppLayout'
import { ConfirmDialog } from './components/ConfirmDialog'
import { CreateTripModal } from './components/CreateTripModal'
import { DetailsPanel } from './components/DetailsPanel'
import { Sidebar } from './components/Sidebar'
import { TripDetail } from './components/TripDetail'
import type { ActivityDetails, ActivityInput } from './types/itinerary'
import type { CreateTripInput, Trip, TripWithDestinations } from './types/trip'
import { formatLongDate } from './utils/dates'
import './App.css'

function App() {
  const [trips, setTrips] = useState<Trip[]>([])
  const [destinationCounts, setDestinationCounts] = useState<Record<number, number>>({})
  const [tripsLoading, setTripsLoading] = useState(true)
  const [tripsError, setTripsError] = useState<string | null>(null)
  const [tripsVersion, setTripsVersion] = useState(0)

  const [selectedTripId, setSelectedTripId] = useState<number | null>(null)
  const [selectedTrip, setSelectedTrip] = useState<TripWithDestinations | null>(null)
  const [tripLoading, setTripLoading] = useState(false)
  const [tripError, setTripError] = useState<string | null>(null)
  const [tripVersion, setTripVersion] = useState(0)

  const [createTripOpen, setCreateTripOpen] = useState(false)
  const [creatingTrip, setCreatingTrip] = useState(false)
  const [createTripError, setCreateTripError] = useState<string | null>(null)

  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null)
  const [selectedActivity, setSelectedActivity] = useState<ActivityDetails | null>(null)
  const [activityLoading, setActivityLoading] = useState(false)
  const [activityError, setActivityError] = useState<string | null>(null)
  const [activityVersion, setActivityVersion] = useState(0)
  const [itineraryReloadToken, setItineraryReloadToken] = useState(0)

  const [activityFormOpen, setActivityFormOpen] = useState(false)
  const [activityFormMode, setActivityFormMode] = useState<'create' | 'edit'>('create')
  const [activityFormDayId, setActivityFormDayId] = useState<number | null>(null)
  const [activityFormDayLabel, setActivityFormDayLabel] = useState<string | undefined>()
  const [activitySubmitting, setActivitySubmitting] = useState(false)
  const [activityFormError, setActivityFormError] = useState<string | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadTrips() {
      setTripsLoading(true)
      setTripsError(null)

      try {
        const list = await getTrips()
        if (cancelled) return

        setTrips(list)

        const counts: Record<number, number> = {}
        await Promise.all(
          list.map(async (trip) => {
            try {
              const detail = await getTrip(trip.id)
              counts[trip.id] = detail.destinations.length
            } catch {
              // Destination counts are optional in the sidebar.
            }
          }),
        )
        if (cancelled) return
        setDestinationCounts(counts)

        setSelectedTripId((current) => {
          if (current != null && list.some((trip) => trip.id === current)) {
            return current
          }
          return list[0]?.id ?? null
        })
      } catch {
        if (cancelled) return
        setTrips([])
        setDestinationCounts({})
        setSelectedTripId(null)
        setSelectedTrip(null)
        setTripsError('Unable to load trips. Please try again.')
      } finally {
        if (!cancelled) setTripsLoading(false)
      }
    }

    void loadTrips()
    return () => {
      cancelled = true
    }
  }, [tripsVersion])

  useEffect(() => {
    setSelectedActivityId(null)
    setSelectedActivity(null)
    setActivityError(null)
  }, [selectedTripId])

  useEffect(() => {
    if (selectedTripId == null) {
      setSelectedTrip(null)
      setTripError(null)
      setTripLoading(false)
      return
    }

    const tripId = selectedTripId
    let cancelled = false

    async function loadSelectedTrip() {
      setTripLoading(true)
      setTripError(null)

      try {
        const detail = await getTrip(tripId)
        if (cancelled) return
        setSelectedTrip(detail)
        setDestinationCounts((current) => ({
          ...current,
          [tripId]: detail.destinations.length,
        }))
      } catch {
        if (cancelled) return
        setSelectedTrip(null)
        setTripError('Unable to load this trip. Please try again.')
      } finally {
        if (!cancelled) setTripLoading(false)
      }
    }

    void loadSelectedTrip()
    return () => {
      cancelled = true
    }
  }, [selectedTripId, tripVersion])

  useEffect(() => {
    if (selectedActivityId == null) {
      setSelectedActivity(null)
      setActivityError(null)
      setActivityLoading(false)
      return
    }

    const activityId = selectedActivityId
    let cancelled = false

    async function loadActivity() {
      setActivityLoading(true)
      setActivityError(null)
      try {
        const detail = await getActivity(activityId)
        if (cancelled) return
        setSelectedActivity(detail)
      } catch {
        if (cancelled) return
        setSelectedActivity(null)
        setActivityError('Unable to load activity details. Please try again.')
      } finally {
        if (!cancelled) setActivityLoading(false)
      }
    }

    void loadActivity()
    return () => {
      cancelled = true
    }
  }, [selectedActivityId, activityVersion])

  function openCreateTripModal() {
    setCreateTripError(null)
    setCreateTripOpen(true)
  }

  async function handleCreateTrip(input: CreateTripInput) {
    setCreatingTrip(true)
    setCreateTripError(null)

    try {
      const created = await createTrip(input)
      setCreateTripOpen(false)
      setSelectedTripId(created.id)
      setTripsVersion((value) => value + 1)
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to create trip. Please try again.'
      setCreateTripError(message)
    } finally {
      setCreatingTrip(false)
    }
  }

  function openCreateActivity(dayId: number, dayLabel: string) {
    setActivityFormMode('create')
    setActivityFormDayId(dayId)
    setActivityFormDayLabel(dayLabel)
    setActivityFormError(null)
    setActivityFormOpen(true)
  }

  function openEditActivity() {
    if (!selectedActivity) return
    setActivityFormMode('edit')
    setActivityFormDayId(selectedActivity.dayId)
    setActivityFormDayLabel(
      `Day ${selectedActivity.day.dayNumber} · ${formatLongDate(selectedActivity.day.date)}`,
    )
    setActivityFormError(null)
    setActivityFormOpen(true)
  }

  async function handleActivityFormSubmit(input: ActivityInput) {
    setActivitySubmitting(true)
    setActivityFormError(null)

    try {
      if (activityFormMode === 'create') {
        if (activityFormDayId == null) {
          throw new Error('No day selected for the new activity.')
        }
        const created = await createActivity({
          ...input,
          dayId: activityFormDayId,
        })
        setActivityFormOpen(false)
        setItineraryReloadToken((value) => value + 1)
        setSelectedActivityId(created.id)
      } else if (selectedActivityId != null) {
        await updateActivity(selectedActivityId, input)
        setActivityFormOpen(false)
        setItineraryReloadToken((value) => value + 1)
        setActivityVersion((value) => value + 1)
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : activityFormMode === 'create'
            ? 'Unable to create activity. Please try again.'
            : 'Unable to update activity. Please try again.'
      setActivityFormError(message)
    } finally {
      setActivitySubmitting(false)
    }
  }

  async function handleDeleteActivity() {
    if (selectedActivityId == null) return
    setDeleting(true)
    setDeleteError(null)

    try {
      await deleteActivity(selectedActivityId)
      setDeleteOpen(false)
      setSelectedActivityId(null)
      setSelectedActivity(null)
      setItineraryReloadToken((value) => value + 1)
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to delete activity. Please try again.'
      setDeleteError(message)
    } finally {
      setDeleting(false)
    }
  }

  const activityDayLabel = activityFormDayLabel
  return (
    <>
      <AppLayout
        sidebar={
          <Sidebar
            trips={trips}
            destinationCounts={destinationCounts}
            selectedTripId={selectedTripId}
            loading={tripsLoading}
            error={tripsError}
            onSelectTrip={setSelectedTripId}
            onCreateTrip={openCreateTripModal}
            onRetry={() => setTripsVersion((value) => value + 1)}
          />
        }
        details={
          <DetailsPanel
            activity={selectedActivity}
            loading={activityLoading}
            error={activityError}
            onEdit={openEditActivity}
            onDelete={() => {
              setDeleteError(null)
              setDeleteOpen(true)
            }}
            onRetry={() => setActivityVersion((value) => value + 1)}
          />
        }
      >
        <TripDetail
          trip={selectedTrip}
          loading={tripLoading || (tripsLoading && selectedTripId != null)}
          error={tripError}
          hasTrips={trips.length > 0}
          selectedActivityId={selectedActivityId}
          itineraryReloadToken={itineraryReloadToken}
          onCreateTrip={openCreateTripModal}
          onRetry={() => setTripVersion((value) => value + 1)}
          onEditTrip={() => {
            // Edit trip flow will be implemented in a later step.
          }}
          onSelectActivity={setSelectedActivityId}
          onAddActivity={openCreateActivity}
          onActivitiesChanged={() => setActivityVersion((value) => value + 1)}
        />
      </AppLayout>

      <CreateTripModal
        open={createTripOpen}
        submitting={creatingTrip}
        error={createTripError}
        onClose={() => {
          if (!creatingTrip) {
            setCreateTripOpen(false)
            setCreateTripError(null)
          }
        }}
        onSubmit={handleCreateTrip}
      />

      <ActivityFormModal
        open={activityFormOpen}
        mode={activityFormMode}
        dayLabel={activityDayLabel}
        initial={activityFormMode === 'edit' ? selectedActivity : null}
        submitting={activitySubmitting}
        error={activityFormError}
        onClose={() => {
          if (!activitySubmitting) {
            setActivityFormOpen(false)
            setActivityFormError(null)
          }
        }}
        onSubmit={handleActivityFormSubmit}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete activity"
        message={
          selectedActivity
            ? `Delete “${selectedActivity.name}”? This cannot be easily undone.`
            : 'Delete this activity? This cannot be easily undone.'
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        confirming={deleting}
        error={deleteError}
        onCancel={() => {
          if (!deleting) {
            setDeleteOpen(false)
            setDeleteError(null)
          }
        }}
        onConfirm={() => {
          void handleDeleteActivity()
        }}
      />
    </>
  )
}

export default App
