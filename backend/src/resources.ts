import { getDatabase } from './db/index.js';
import { badRequest, notFound } from './errors.js';
import type {
  ActivityRow,
  DayRow,
  DestinationRow,
  TripRow,
} from './mappers.js';

export function getTripOrThrow(tripId: number): TripRow {
  const trip = getDatabase()
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(tripId) as TripRow | undefined;

  if (!trip) {
    throw notFound(`Trip with id ${tripId} not found`);
  }
  return trip;
}

export function getDestinationOrThrow(destinationId: number): DestinationRow {
  const destination = getDatabase()
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE id = ?`,
    )
    .get(destinationId) as DestinationRow | undefined;

  if (!destination) {
    throw notFound(`Destination with id ${destinationId} not found`);
  }
  return destination;
}

export function getDayOrThrow(dayId: number): DayRow {
  const day = getDatabase()
    .prepare(
      `SELECT id, trip_id, destination_id, date, day_number, title
       FROM days
       WHERE id = ?`,
    )
    .get(dayId) as DayRow | undefined;

  if (!day) {
    throw notFound(`Day with id ${dayId} not found`);
  }
  return day;
}

export function getActivityOrThrow(activityId: number): ActivityRow {
  const activity = getDatabase()
    .prepare(
      `SELECT id, day_id, destination_id, name, description, location, time,
              duration, category, notes, position, created_at, updated_at
       FROM activities
       WHERE id = ?`,
    )
    .get(activityId) as ActivityRow | undefined;

  if (!activity) {
    throw notFound(`Activity with id ${activityId} not found`);
  }
  return activity;
}

/** Ensures destination exists and belongs to the given trip. */
export function assertDestinationBelongsToTrip(
  destinationId: number,
  tripId: number,
): DestinationRow {
  const destination = getDestinationOrThrow(destinationId);
  if (destination.trip_id !== tripId) {
    throw badRequest(
      `Destination ${destinationId} does not belong to trip ${tripId}`,
    );
  }
  return destination;
}

export function nextActivityPosition(dayId: number): number {
  const row = getDatabase()
    .prepare(
      `SELECT COUNT(*) AS count, COALESCE(MAX(position), 0) AS max_position
       FROM activities
       WHERE day_id = ?`,
    )
    .get(dayId) as { count: number; max_position: number };

  // Empty day starts at 1; otherwise append after the current max.
  if (row.count === 0) {
    return 1;
  }
  return row.max_position + 1;
}

/** Returns activity IDs for a day in current display order. */
export function getOrderedActivityIds(dayId: number): number[] {
  const rows = getDatabase()
    .prepare(
      `SELECT id
       FROM activities
       WHERE day_id = ?
       ORDER BY position ASC, id ASC`,
    )
    .all(dayId) as Array<{ id: number }>;
  return rows.map((row) => row.id);
}

/** Writes contiguous 1..n positions for the given ordered activity IDs. */
export function applyActivityOrder(orderedIds: number[]): void {
  const db = getDatabase();
  const update = db.prepare(
    `UPDATE activities SET position = ?, updated_at = ? WHERE id = ?`,
  );
  const now = new Date().toISOString();
  orderedIds.forEach((id, index) => {
    update.run(index + 1, now, id);
  });
}

/** Reassigns positions to 1..n in current order for a day. */
export function renumberActivityPositions(dayId: number): void {
  applyActivityOrder(getOrderedActivityIds(dayId));
}

/**
 * Reorders an activity within its current day.
 * `newPosition` is 1-based and clamped to the valid range.
 */
export function reorderActivity(
  activityId: number,
  newPosition: number,
): ActivityRow {
  const activity = getActivityOrThrow(activityId);
  const dayId = activity.day_id;
  const ids = getOrderedActivityIds(dayId);
  const fromIndex = ids.indexOf(activityId);

  if (fromIndex === -1) {
    throw notFound(`Activity with id ${activityId} not found on day ${dayId}`);
  }

  const targetIndex = Math.max(0, Math.min(newPosition - 1, ids.length - 1));
  if (fromIndex === targetIndex) {
    return getActivityOrThrow(activityId);
  }

  ids.splice(fromIndex, 1);
  ids.splice(targetIndex, 0, activityId);

  const db = getDatabase();
  db.transaction(() => {
    applyActivityOrder(ids);
  })();

  return getActivityOrThrow(activityId);
}

/**
 * Moves an activity to another day (or reorders within the same day).
 * `targetPosition` is 1-based and clamped to the valid range.
 */
export function moveActivity(
  activityId: number,
  targetDayId: number,
  targetPosition: number,
): ActivityRow {
  const activity = getActivityOrThrow(activityId);
  const sourceDay = getDayOrThrow(activity.day_id);
  const targetDay = getDayOrThrow(targetDayId);

  if (sourceDay.trip_id !== targetDay.trip_id) {
    throw badRequest('Cannot move an activity to a day on a different trip');
  }

  if (activity.day_id === targetDayId) {
    return reorderActivity(activityId, targetPosition);
  }

  const sourceDayId = activity.day_id;
  const targetIds = getOrderedActivityIds(targetDayId).filter(
    (id) => id !== activityId,
  );
  const insertIndex = Math.max(
    0,
    Math.min(targetPosition - 1, targetIds.length),
  );
  targetIds.splice(insertIndex, 0, activityId);

  const db = getDatabase();
  const now = new Date().toISOString();

  db.transaction(() => {
    db.prepare(
      `UPDATE activities
       SET day_id = ?, destination_id = ?, updated_at = ?
       WHERE id = ?`,
    ).run(targetDayId, targetDay.destination_id, now, activityId);

    applyActivityOrder(targetIds);
    renumberActivityPositions(sourceDayId);
  })();

  return getActivityOrThrow(activityId);
}
