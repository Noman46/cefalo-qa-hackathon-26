import { badRequest } from './errors.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseId(
  value: string | string[] | undefined,
  label = 'id',
): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number(raw);
  if (!raw || !Number.isInteger(id) || id <= 0) {
    throw badRequest(`Invalid ${label}`);
  }
  return id;
}

export function requireString(
  body: Record<string, unknown>,
  field: string,
): string {
  const value = body[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest(`"${field}" is required and must be a non-empty string`);
  }
  return value.trim();
}

export function optionalString(
  body: Record<string, unknown>,
  field: string,
): string | undefined {
  if (!(field in body) || body[field] === undefined) {
    return undefined;
  }
  const value = body[field];
  if (typeof value !== 'string') {
    throw badRequest(`"${field}" must be a string`);
  }
  return value.trim();
}

export function stringOrEmpty(
  body: Record<string, unknown>,
  field: string,
): string {
  const value = body[field];
  if (typeof value !== 'string') {
    throw badRequest(`"${field}" must be a string`);
  }
  return value.trim();
}

export function requireDate(
  body: Record<string, unknown>,
  field: string,
): string {
  const value = requireString(body, field);
  if (!DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
    throw badRequest(`"${field}" must be a valid date in YYYY-MM-DD format`);
  }
  return value;
}

export function optionalDate(
  body: Record<string, unknown>,
  field: string,
): string | undefined {
  if (!(field in body) || body[field] === undefined) {
    return undefined;
  }
  const value = body[field];
  if (
    typeof value !== 'string' ||
    !DATE_RE.test(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    throw badRequest(`"${field}" must be a valid date in YYYY-MM-DD format`);
  }
  return value;
}

export function assertDateOrder(startDate: string, endDate: string): void {
  if (startDate > endDate) {
    throw badRequest('"startDate" must be on or before "endDate"');
  }
}

export function requirePositiveInt(
  body: Record<string, unknown>,
  field: string,
): number {
  const value = body[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw badRequest(`"${field}" is required and must be a positive integer`);
  }
  return value;
}

export function optionalNonNegativeInt(
  body: Record<string, unknown>,
  field: string,
  fallback: number,
): number {
  if (!(field in body) || body[field] === undefined) {
    return fallback;
  }
  const value = body[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw badRequest(`"${field}" must be a non-negative integer`);
  }
  return value;
}

export function optionalTime(
  body: Record<string, unknown>,
  field: string,
  fallback = '',
): string {
  if (!(field in body) || body[field] === undefined) {
    return fallback;
  }
  const value = body[field];
  if (typeof value !== 'string') {
    throw badRequest(`"${field}" must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return '';
  }
  if (!TIME_RE.test(trimmed)) {
    throw badRequest(`"${field}" must be a valid time in HH:MM format`);
  }
  return trimmed;
}

/**
 * Reads an optional nullable foreign key.
 * - omitted → undefined (keep existing on update)
 * - null → null (clear association)
 * - number → validated positive id
 */
export function optionalNullableId(
  body: Record<string, unknown>,
  field: string,
): number | null | undefined {
  if (!(field in body)) {
    return undefined;
  }
  const value = body[field];
  if (value === null) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw badRequest(`"${field}" must be a positive integer or null`);
  }
  return value;
}

export function asObject(body: unknown): Record<string, unknown> {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object');
  }
  return body as Record<string, unknown>;
}

export function requireQueryString(value: unknown, label: string): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw badRequest(`"${label}" query parameter is required`);
  }
  return raw.trim();
}
