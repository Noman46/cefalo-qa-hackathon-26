import type { Activity, Day, Destination, Trip } from './db/types.js';

export type TripRow = {
  id: number;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
};

export type DestinationRow = {
  id: number;
  trip_id: number;
  city: string;
  country: string;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
};

export type DayRow = {
  id: number;
  trip_id: number;
  destination_id: number | null;
  date: string;
  day_number: number;
  title: string;
};

export type ActivityRow = {
  id: number;
  day_id: number;
  destination_id: number | null;
  name: string;
  description: string;
  location: string;
  time: string;
  duration: number;
  category: string;
  notes: string;
  position: number;
  created_at: string;
  updated_at: string;
};

export function mapTrip(row: TripRow): Trip {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDestination(row: DestinationRow): Destination {
  return {
    id: row.id,
    tripId: row.trip_id,
    city: row.city,
    country: row.country,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDay(row: DayRow): Day {
  return {
    id: row.id,
    tripId: row.trip_id,
    destinationId: row.destination_id,
    date: row.date,
    dayNumber: row.day_number,
    title: row.title,
  };
}

export function mapActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    dayId: row.day_id,
    destinationId: row.destination_id,
    name: row.name,
    description: row.description,
    location: row.location,
    time: row.time,
    duration: row.duration,
    category: row.category,
    notes: row.notes,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
