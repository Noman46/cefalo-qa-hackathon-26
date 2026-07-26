import type { Destination, Trip } from './trip'

export type Day = {
  id: number
  tripId: number
  destinationId: number | null
  date: string
  dayNumber: number
  title: string
}

export type DayWithDestination = Day & {
  destination: Destination | null
}

export type Activity = {
  id: number
  dayId: number
  destinationId: number | null
  name: string
  description: string
  location: string
  time: string
  duration: number
  category: string
  notes: string
  position: number
  createdAt: string
  updatedAt: string
}

export type ActivityDetails = Activity & {
  day: Day
  trip: Trip
  destination: Destination | null
}

export type ActivityInput = {
  dayId?: number
  name: string
  description?: string
  location?: string
  time?: string
  duration?: number
  category?: string
  notes?: string
}
