import { Router } from 'express';
import { getDatabase } from '../db/index.js';
import {
  mapActivity,
  mapDay,
  mapDestination,
  mapTrip,
  type ActivityRow,
  type DayRow,
  type DestinationRow,
} from '../mappers.js';
import {
  assertDestinationBelongsToTrip,
  getDayOrThrow,
  getTripOrThrow,
} from '../resources.js';
import {
  asObject,
  optionalNullableId,
  parseId,
  requireDate,
  requirePositiveInt,
  stringOrEmpty,
} from '../validation.js';

export const daysRouter = Router();
export const tripDaysRouter = Router({ mergeParams: true });

const DAY_SELECT = `SELECT id, trip_id, destination_id, date, day_number, title FROM days`;
const DEST_SELECT = `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at FROM destinations`;
const ACTIVITY_SELECT = `SELECT id, day_id, destination_id, name, description, location, time,
       duration, category, notes, position, created_at, updated_at
FROM activities`;

tripDaysRouter.get('/', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  getTripOrThrow(tripId);

  const db = getDatabase();
  const days = db
    .prepare(
      `${DAY_SELECT}
       WHERE trip_id = ?
       ORDER BY date ASC, day_number ASC, id ASC`,
    )
    .all(tripId) as DayRow[];

  const destStmt = db.prepare(`${DEST_SELECT} WHERE id = ?`);

  const result = days.map((day) => {
    const destination = day.destination_id
      ? mapDestination(destStmt.get(day.destination_id) as DestinationRow)
      : null;

    return {
      ...mapDay(day),
      destination,
    };
  });

  res.json(result);
});

tripDaysRouter.post('/', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  getTripOrThrow(tripId);

  const body = asObject(req.body);
  const date = requireDate(body, 'date');
  const dayNumber = requirePositiveInt(body, 'dayNumber');
  const title = 'title' in body ? stringOrEmpty(body, 'title') : '';
  const destinationId = resolveDestinationId(body, tripId, null);

  const db = getDatabase();
  const result = db
    .prepare(
      `INSERT INTO days (trip_id, destination_id, date, day_number, title)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(tripId, destinationId, date, dayNumber, title);

  const day = db
    .prepare(`${DAY_SELECT} WHERE id = ?`)
    .get(result.lastInsertRowid) as DayRow;

  res.status(201).json(mapDay(day));
});

daysRouter.get('/:id', (req, res) => {
  const id = parseId(req.params.id, 'day id');
  const day = getDayOrThrow(id);
  const trip = getTripOrThrow(day.trip_id);
  const db = getDatabase();

  const destination = day.destination_id
    ? mapDestination(
        db
          .prepare(`${DEST_SELECT} WHERE id = ?`)
          .get(day.destination_id) as DestinationRow,
      )
    : null;

  const activities = (
    db
      .prepare(
        `${ACTIVITY_SELECT}
         WHERE day_id = ?
         ORDER BY position ASC, id ASC`,
      )
      .all(id) as ActivityRow[]
  ).map(mapActivity);

  res.json({
    ...mapDay(day),
    trip: mapTrip(trip),
    destination,
    activities,
  });
});

daysRouter.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'day id');
  const existing = getDayOrThrow(id);
  const body = asObject(req.body);

  const date = 'date' in body ? requireDate(body, 'date') : existing.date;
  const dayNumber =
    'dayNumber' in body
      ? requirePositiveInt(body, 'dayNumber')
      : existing.day_number;
  const title =
    'title' in body ? stringOrEmpty(body, 'title') : existing.title;
  const destinationId = resolveDestinationId(
    body,
    existing.trip_id,
    existing.destination_id,
  );

  const db = getDatabase();
  db.prepare(
    `UPDATE days
     SET destination_id = ?, date = ?, day_number = ?, title = ?
     WHERE id = ?`,
  ).run(destinationId, date, dayNumber, title, id);

  const day = db.prepare(`${DAY_SELECT} WHERE id = ?`).get(id) as DayRow;
  res.json(mapDay(day));
});

daysRouter.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'day id');
  getDayOrThrow(id);

  // Activities cascade via foreign key ON DELETE CASCADE.
  getDatabase().prepare('DELETE FROM days WHERE id = ?').run(id);

  res.json({ message: `Day ${id} deleted successfully` });
});

function resolveDestinationId(
  body: Record<string, unknown>,
  tripId: number,
  fallback: number | null,
): number | null {
  const parsed = optionalNullableId(body, 'destinationId');
  if (parsed === undefined) {
    return fallback;
  }
  if (parsed === null) {
    return null;
  }
  assertDestinationBelongsToTrip(parsed, tripId);
  return parsed;
}
