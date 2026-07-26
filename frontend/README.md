# Frontend

React + Vite + TypeScript UI for Travel Planner.

## Scripts

| Command           | Description                      |
| ----------------- | -------------------------------- |
| `npm run dev`     | Start Vite dev server            |
| `npm run build`   | Type-check and production build  |
| `npm run preview` | Preview production build         |

Default URL: **http://localhost:5173**

API requests to `/api/*` are proxied to the backend at `http://localhost:3001`.

Optional env (see `.env.example`):

```bash
VITE_API_BASE_URL=
```

Leave empty for same-origin / Vite proxy in local development.
