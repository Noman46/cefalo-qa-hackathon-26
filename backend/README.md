# Backend

Express + TypeScript REST API for Travel Planner.

## Scripts

| Command           | Description                                      |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Start API with hot reload (tsx)                  |
| `npm run build`   | Compile TypeScript to `dist/`                    |
| `npm start`       | Run compiled server                              |
| `npm run db:reset`| Delete local SQLite DB, recreate tables, re-seed |

Default port: **3001**

Health check: `GET /api/health`

## Database

SQLite file: `../database/travel-planner.db`

Initialization and seeding live under `src/db/`. The REST API for trips/days/activities will be added in a later step.
