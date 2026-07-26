import cors from 'cors';
import express from 'express';
import { initDatabase } from './db/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  activitiesRouter,
  dayActivitiesRouter,
  tripActivitiesRouter,
} from './routes/activities.js';
import { daysRouter, tripDaysRouter } from './routes/days.js';
import {
  destinationsRouter,
  tripDestinationsRouter,
} from './routes/destinations.js';
import { tripsRouter } from './routes/trips.js';

const PORT = Number(process.env.PORT) || 3001;
const APP_NAME = 'Travel Planner';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    application: APP_NAME,
  });
});

app.use('/api/trips', tripsRouter);
app.use('/api/trips/:tripId/destinations', tripDestinationsRouter);
app.use('/api/trips/:tripId/days', tripDaysRouter);
app.use('/api/trips/:tripId/activities', tripActivitiesRouter);
app.use('/api/destinations', destinationsRouter);
app.use('/api/days', daysRouter);
app.use('/api/days/:dayId/activities', dayActivitiesRouter);
app.use('/api/activities', activitiesRouter);

app.use(errorHandler);

initDatabase();

app.listen(PORT, () => {
  console.log(`${APP_NAME} API listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
