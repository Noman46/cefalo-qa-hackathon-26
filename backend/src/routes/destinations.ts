import { Router } from 'express';
import { getDatabase } from '../db/index.js';
import { notFound } from '../errors.js';
import {
  mapDestination,
  mapTrip,
  type DestinationRow,
  type TripRow,
} from '../mappers.js';
import {
  asObject,
  assertDateOrder,
  parseId,
  requireDate,
  requireString,
} from '../validation.js';

export const destinationsRouter = Router();

/** Nested under /api/trips/:tripId/destinations */
export const tripDestinationsRouter = Router({ mergeParams: true });

tripDestinationsRouter.get('/', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  const db = getDatabase();

  ensureTripExists(tripId);

  const rows = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE trip_id = ?
       ORDER BY start_date ASC, id ASC`,
    )
    .all(tripId) as DestinationRow[];

  res.json(rows.map(mapDestination));
});

tripDestinationsRouter.post('/', (req, res) => {
  const tripId = parseId(
    (req.params as { tripId?: string }).tripId,
    'trip id',
  );
  ensureTripExists(tripId);

  const body = asObject(req.body);
  const city = requireString(body, 'city');
  const country = requireString(body, 'country');
  const startDate = requireDate(body, 'startDate');
  const endDate = requireDate(body, 'endDate');
  assertDateOrder(startDate, endDate);

  const db = getDatabase();
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO destinations
         (trip_id, city, country, start_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(tripId, city, country, startDate, endDate, now, now);

  const destination = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE id = ?`,
    )
    .get(result.lastInsertRowid) as DestinationRow;

  res.status(201).json(mapDestination(destination));
});

destinationsRouter.get('/:id', (req, res) => {
  const id = parseId(req.params.id, 'destination id');
  const db = getDatabase();

  const destinationRow = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE id = ?`,
    )
    .get(id) as DestinationRow | undefined;

  if (!destinationRow) {
    throw notFound(`Destination with id ${id} not found`);
  }

  const tripRow = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(destinationRow.trip_id) as TripRow | undefined;

  res.json({
    ...mapDestination(destinationRow),
    trip: tripRow ? mapTrip(tripRow) : null,
  });
});

destinationsRouter.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'destination id');
  const body = asObject(req.body);
  const db = getDatabase();

  const existing = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE id = ?`,
    )
    .get(id) as DestinationRow | undefined;

  if (!existing) {
    throw notFound(`Destination with id ${id} not found`);
  }

  const city = 'city' in body ? requireString(body, 'city') : existing.city;
  const country =
    'country' in body ? requireString(body, 'country') : existing.country;
  const startDate =
    'startDate' in body
      ? requireDate(body, 'startDate')
      : existing.start_date;
  const endDate =
    'endDate' in body ? requireDate(body, 'endDate') : existing.end_date;

  assertDateOrder(startDate, endDate);

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE destinations
     SET city = ?, country = ?, start_date = ?, end_date = ?, updated_at = ?
     WHERE id = ?`,
  ).run(city, country, startDate, endDate, now, id);

  const destination = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE id = ?`,
    )
    .get(id) as DestinationRow;

  res.json(mapDestination(destination));
});

destinationsRouter.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'destination id');
  const db = getDatabase();

  const existing = db
    .prepare('SELECT id FROM destinations WHERE id = ?')
    .get(id) as { id: number } | undefined;

  if (!existing) {
    throw notFound(`Destination with id ${id} not found`);
  }

  // Related days/activities keep their rows; destination_id is set to NULL.
  db.prepare('DELETE FROM destinations WHERE id = ?').run(id);

  res.json({ message: `Destination ${id} deleted successfully` });
});

function ensureTripExists(tripId: number): void {
  const db = getDatabase();
  const trip = db
    .prepare('SELECT id FROM trips WHERE id = ?')
    .get(tripId) as { id: number } | undefined;

  if (!trip) {
    throw notFound(`Trip with id ${tripId} not found`);
  }
}
