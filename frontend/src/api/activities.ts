import { apiRequest } from './client'
import type {
  Activity,
  ActivityDetails,
  ActivityInput,
} from '../types/itinerary'

export function getDayActivities(dayId: number): Promise<Activity[]> {
  return apiRequest<Activity[]>(`/api/days/${dayId}/activities`)
}

export function getActivity(id: number): Promise<ActivityDetails> {
  return apiRequest<ActivityDetails>(`/api/activities/${id}`)
}

export function createActivity(
  input: ActivityInput & { dayId: number },
): Promise<Activity> {
  return apiRequest<Activity>('/api/activities', {
    method: 'POST',
    body: input,
  })
}

export function updateActivity(
  id: number,
  input: Omit<ActivityInput, 'dayId'>,
): Promise<Activity> {
  return apiRequest<Activity>(`/api/activities/${id}`, {
    method: 'PUT',
    body: input,
  })
}

export function deleteActivity(id: number): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/activities/${id}`, {
    method: 'DELETE',
  })
}

export function reorderActivity(
  id: number,
  position: number,
): Promise<Activity> {
  return apiRequest<Activity>(`/api/activities/${id}/reorder`, {
    method: 'PUT',
    body: { position },
  })
}

export function moveActivity(
  id: number,
  targetDayId: number,
  targetPosition: number,
): Promise<Activity> {
  return apiRequest<Activity>(`/api/activities/${id}/move`, {
    method: 'PUT',
    body: { targetDayId, targetPosition },
  })
}
