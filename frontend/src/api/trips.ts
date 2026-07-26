import { apiRequest } from './client'
import type { CreateTripInput, Trip, TripWithDestinations } from '../types/trip'

export function getTrips(): Promise<Trip[]> {
  return apiRequest<Trip[]>('/api/trips')
}

export function getTrip(id: number): Promise<TripWithDestinations> {
  return apiRequest<TripWithDestinations>(`/api/trips/${id}`)
}

export function createTrip(input: CreateTripInput): Promise<Trip> {
  return apiRequest<Trip>('/api/trips', {
    method: 'POST',
    body: input,
  })
}
