import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    const response: { error: string; details?: unknown } = {
      error: err.message,
    };
    if (err.details !== undefined) {
      response.details = err.details;
    }
    res.status(err.statusCode).json(response);
    return;
  }

  // Express body-parser JSON syntax errors
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({ error: 'Invalid JSON in request body' });
    return;
  }

  console.error('Unexpected server error:', err);
  res.status(500).json({ error: 'Internal server error' });
}
