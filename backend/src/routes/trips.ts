import { Router } from 'express';
import { getDatabase } from '../db/index.js';
import { badRequest, notFound } from '../errors.js';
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

export const tripsRouter = Router();

tripsRouter.get('/', (_req, res) => {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       ORDER BY start_date ASC, id ASC`,
    )
    .all() as TripRow[];

  res.json(rows.map(mapTrip));
});

tripsRouter.get('/:id', (req, res) => {
  const id = parseId(req.params.id, 'trip id');
  const db = getDatabase();

  const tripRow = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(id) as TripRow | undefined;

  if (!tripRow) {
    throw notFound(`Trip with id ${id} not found`);
  }

  const destinationRows = db
    .prepare(
      `SELECT id, trip_id, city, country, start_date, end_date, created_at, updated_at
       FROM destinations
       WHERE trip_id = ?
       ORDER BY start_date ASC, id ASC`,
    )
    .all(id) as DestinationRow[];

  res.json({
    ...mapTrip(tripRow),
    destinations: destinationRows.map(mapDestination),
  });
});

tripsRouter.post('/', (req, res) => {
  const body = asObject(req.body);
  const name = requireString(body, 'name');
  const description =
    'description' in body ? stringField(body, 'description') : '';
  const startDate = requireDate(body, 'startDate');
  const endDate = requireDate(body, 'endDate');
  assertDateOrder(startDate, endDate);

  const db = getDatabase();
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO trips (name, description, start_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(name, description, startDate, endDate, now, now);

  const trip = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(result.lastInsertRowid) as TripRow;

  res.status(201).json(mapTrip(trip));
});

tripsRouter.put('/:id', (req, res) => {
  const id = parseId(req.params.id, 'trip id');
  const body = asObject(req.body);
  const db = getDatabase();

  const existing = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(id) as TripRow | undefined;

  if (!existing) {
    throw notFound(`Trip with id ${id} not found`);
  }

  const name = 'name' in body ? requireString(body, 'name') : existing.name;
  const description =
    'description' in body
      ? stringField(body, 'description')
      : existing.description;
  const startDate =
    'startDate' in body
      ? requireDate(body, 'startDate')
      : existing.start_date;
  const endDate =
    'endDate' in body ? requireDate(body, 'endDate') : existing.end_date;

  assertDateOrder(startDate, endDate);

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE trips
     SET name = ?, description = ?, start_date = ?, end_date = ?, updated_at = ?
     WHERE id = ?`,
  ).run(name, description, startDate, endDate, now, id);

  const trip = db
    .prepare(
      `SELECT id, name, description, start_date, end_date, created_at, updated_at
       FROM trips
       WHERE id = ?`,
    )
    .get(id) as TripRow;

  res.json(mapTrip(trip));
});

tripsRouter.delete('/:id', (req, res) => {
  const id = parseId(req.params.id, 'trip id');
  const db = getDatabase();

  const existing = db
    .prepare('SELECT id FROM trips WHERE id = ?')
    .get(id) as { id: number } | undefined;

  if (!existing) {
    throw notFound(`Trip with id ${id} not found`);
  }

  // Destinations, days, and activities cascade via foreign keys.
  db.prepare('DELETE FROM trips WHERE id = ?').run(id);

  res.json({ message: `Trip ${id} deleted successfully` });
});

function stringField(body: Record<string, unknown>, field: string): string {
  const value = body[field];
  if (typeof value !== 'string') {
    throw badRequest(`"${field}" must be a string`);
  }
  return value.trim();
}
