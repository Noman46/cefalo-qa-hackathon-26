/** Domain types for Travel Planner entities (camelCase). */

export type Trip = {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
};

export type Destination = {
  id: number;
  tripId: number;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
};

export type Day = {
  id: number;
  tripId: number;
  destinationId: number | null;
  date: string;
  dayNumber: number;
  title: string;
};

export type Activity = {
  id: number;
  dayId: number;
  destinationId: number | null;
  name: string;
  description: string;
  location: string;
  time: string;
  /** Duration in minutes. */
  duration: number;
  category: string;
  notes: string;
  /** Order within the day (for drag-and-drop). */
  position: number;
  createdAt: string;
  updatedAt: string;
};
