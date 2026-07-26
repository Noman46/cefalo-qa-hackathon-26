import { apiRequest } from './client'
import type { DayWithDestination } from '../types/itinerary'

export function getTripDays(tripId: number): Promise<DayWithDestination[]> {
  return apiRequest<DayWithDestination[]>(`/api/trips/${tripId}/days`)
}
