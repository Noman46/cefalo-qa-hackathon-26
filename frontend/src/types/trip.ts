export type Trip = {
  id: number
  name: string
  description: string
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
}

export type Destination = {
  id: number
  tripId: number
  city: string
  country: string
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
}

export type TripWithDestinations = Trip & {
  destinations: Destination[]
}

export type CreateTripInput = {
  name: string
  description?: string
  startDate: string
  endDate: string
}
