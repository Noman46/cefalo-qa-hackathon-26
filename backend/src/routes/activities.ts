import { Router } from 'express';
import { getDatabase } from '../db/index.js';
import { badRequest } from '../errors.js';
import {
  mapActivity,
  mapDay,
  mapDestination,
  mapTrip,
  type ActivityRow,
  type DestinationRow,
} from '../mappers.js';
import {
  getActivityOrThrow,
  getDayOrThrow,
  getTripOrThrow,
  moveActivity,
  nextActivityPosition,
  renumberActivityPositions,
  reorderActivity,
} from '../resources.js';
import {
  asObject,
  optionalNonNegativeInt,
  optionalTime,
  parseId,
  requirePositiveInt,
  requireQueryString,
  requireString,
  stringOrEmpty,
} from '../validation.js';

export const activitiesRouter = Router();
export const dayActivitiesRouter = Router({ mergeParams: true });
export const tripActivitiesRouter = Router({ mergeParams: true });

const ACTIVITY_SELECT = `SELECT id, day_id, destination_id, name, description, location, time,
       duration, category, notes, position, created_at, updated_at
FROM activities`;

const DEST_SELECT = `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at FROM destinations`;

dayActivitiesRouter.get('/', (req, res) => {
  const dayId = parseId((req.params as { dayId?: string }).dayId, 'day id');
  getDayOrThrow(dayId);

  const rows = getDatabase()
    .prepare(
      `${ACTIVITY_SELECT}
       WHERE day_id = ?
       ORDER BY position ASC, id ASC`,
    )
    .all(dayId) as ActivityRow[];

  res.json(rows.map(mapActivity));
});

tripActivitiesRouter.get('/search', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  getTripOrThrow(tripId);

  const q = requireQueryString(req.query.q, 'q');
  const like = `%${q}%`;

  const rows = getDatabase()
    .prepare(
      `${ACTIVITY_SELECT}
       WHERE day_id IN (SELECT id FROM days WHERE trip_id = ?)
         AND (
           LOWER(name) LIKE LOWER(?)
           OR LOWER(description) LIKE LOWER(?)
         )
       ORDER BY day_id ASC, position ASC, id ASC`,
    )
    .all(tripId, like, like) as ActivityRow[];

  res.json(rows.map(mapActivity));
});

tripActivitiesRouter.get('/', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  getTripOrThrow(tripId);

  const rows = getDatabase()
    .prepare(
      `SELECT
         a.id, a.day_id, a.destination_id, a.name, a.description, a.location,
         a.time, a.duration, a.category, a.notes, a.position,
         a.created_at, a.updated_at,
         d.id AS d_id, d.trip_id AS d_trip_id, d.destination_id AS d_destination_id,
         d.date AS d_date, d.day_number AS d_day_number, d.title AS d_title,
         dest.id AS dest_id, dest.trip_id AS dest_trip_id, dest.city AS dest_city,
         dest.country AS dest_country, dest.start_date AS dest_start_date,
         dest.end_date AS dest_end_date, dest.created_at AS dest_created_at,
         dest.updated_at AS dest_updated_at
       FROM activities a
       INNER JOIN days d ON d.id = a.day_id
       LEFT JOIN destinations dest
         ON dest.id = COALESCE(a.destination_id, d.destination_id)
       WHERE d.trip_id = ?
       ORDER BY d.date ASC, d.day_number ASC, a.position ASC, a.id ASC`,
    )
    .all(tripId) as Array<
    ActivityRow & {
      d_id: number;
      d_trip_id: number;
      d_destination_id: number | null;
      d_date: string;
      d_day_number: number;
      d_title: string;
      dest_id: number | null;
      dest_trip_id: number | null;
      dest_city: string | null;
      dest_country: string | null;
      dest_start_date: string | null;
      dest_end_date: string | null;
      dest_created_at: string | null;
      dest_updated_at: string | null;
    }
  >;

  res.json(
    rows.map((row) => ({
      ...mapActivity(row),
      day: mapDay({
        id: row.d_id,
        trip_id: row.d_trip_id,
        destination_id: row.d_destination_id,
        date: row.d_date,
        day_number: row.d_day_number,
        title: row.d_title,
      }),
      destination:
        row.dest_id !== null
          ? mapDestination({
              id: row.dest_id,
              trip_id: row.dest_trip_id as number,
              city: row.dest_city as string,
              country: row.dest_country as string,
              start_date: row.dest_start_date as string,
              end_date: row.dest_end_date as string,
              created_at: row.dest_created_at as string,
              updated_at: row.dest_updated_at as string,
            })
          : null,
    })),
  );
});

activitiesRouter.get('/:id', (req, res) => {
  const id = parseId(req.params.id, 'activity id');
  const activity = getActivityOrThrow(id);
  const day = getDayOrThrow(activity.day_id);
  const trip = getTripOrThrow(day.trip_id);
  const db = getDatabase();

  const destinationId = activity.destination_id ?? day.destination_id;
  const destination = destinationId
    ? mapDestination(
        db
          .prepare(`${DEST_SELECT} WHERE id = ?`)
          .get(destinationId) as DestinationRow,
      )
    : null;

  res.json({
    ...mapActivity(activity),
    day: mapDay(day),
    trip: mapTrip(trip),
    destination,
  });
});

activitiesRouter.post('/', (req, res) => {
  const body = asObject(req.body);

  if (
    typeof body.dayId !== 'number' ||
    !Number.isInteger(body.dayId) ||
    body.dayId <= 0
  ) {
    throw badRequest('"dayId" is required and must be a positive integer');
  }

  const dayId = body.dayId;
  const day = getDayOrThrow(dayId);
  getTripOrThrow(day.trip_id);

  const name = requireString(body, 'name');
  const description =
    'description' in body ? stringOrEmpty(body, 'description') : '';
  const location = 'location' in body ? stringOrEmpty(body, 'location') : '';
  const time = optionalTime(body, 'time', '');
  const duration = optionalNonNegativeInt(body, 'duration', 0);
  const category = 'category' in body ? stringOrEmpty(body, 'category') : '';
  const notes = 'notes' in body ? stringOrEmpty(body, 'notes') : '';
  const position = nextActivityPosition(dayId);
  const destinationId = day.destination_id;
  const now = new Date().toISOString();

  const db = getDatabase();
  const result = db
    .prepare(
      `INSERT INTO activities
         (day_id, destination_id, name, description, location, time, duration,
          category, notes, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      dayId,
      destinationId,
      name,
      description,
      location,
      time,
      duration,
      category,
      notes,
      position,
      now,
      now,
    );

  const activity = db
    .prepare(`${ACTIVITY_SELECT} WHERE id = ?`)
    .get(result.lastInsertRowid) as ActivityRow;

  res.status(201).json(mapActivity(activity));
});

activitiesRouter.put('/:id/reorder', (req, res) => {
  const id = parseId(req.params.id, 'activity id');
  getActivityOrThrow(id);
  const body = asObject(req.body);
  const position = requirePositiveInt(body, 'position');
  const activity = reorderActivity(id, position);
  res.json(mapActivity(activity));
});

activitiesRouter.put('/:id/move', (req, res) => {
  const id = parseId(req.params.id, 'activity id');
  getActivityOrThrow(id);
  const body = asObject(req.body);
  const targetDayId = requirePositiveInt(body, 'targetDayId');
  const targetPosition = requirePositiveInt(body, 'targetPosition');
  getDayOrThrow(targetDayId);
  const activity = moveActivity(id, targetDayId, targetPosition);
  res.json(mapActivity(activity));
});

activitiesRouter.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'activity id');
  const existing = getActivityOrThrow(id);
  const body = asObject(req.body);

  const name = 'name' in body ? requireString(body, 'name') : existing.name;
  const description =
    'description' in body
      ? stringOrEmpty(body, 'description')
      : existing.description;
  const location =
    'location' in body ? stringOrEmpty(body, 'location') : existing.location;
  const time =
    'time' in body ? optionalTime(body, 'time', '') : existing.time;
  const duration =
    'duration' in body
      ? optionalNonNegativeInt(body, 'duration', existing.duration)
      : existing.duration;
  const category =
    'category' in body ? stringOrEmpty(body, 'category') : existing.category;
  const notes =
    'notes' in body ? stringOrEmpty(body, 'notes') : existing.notes;

  const now = new Date().toISOString();
  const db = getDatabase();
  db.prepare(
    `UPDATE activities
     SET name = ?, description = ?, location = ?, time = ?, duration = ?,
         category = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    name,
    description,
    location,
    time,
    duration,
    category,
    notes,
    now,
    id,
  );

  const activity = db
    .prepare(`${ACTIVITY_SELECT} WHERE id = ?`)
    .get(id) as ActivityRow;

  res.json(mapActivity(activity));
});

activitiesRouter.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'activity id');
  const existing = getActivityOrThrow(id);
  const dayId = existing.day_id;

  const db = getDatabase();
  const removeAndRenumber = db.transaction(() => {
    db.prepare('DELETE FROM activities WHERE id = ?').run(id);
    renumberActivityPositions(dayId);
  });
  removeAndRenumber();

  res.json({ message: `Activity ${id} deleted successfully` });
});
