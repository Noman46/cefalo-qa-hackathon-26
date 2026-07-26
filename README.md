# Travel Planner

A simple full-stack travel itinerary planner used as a dummy website for QA workshops and hackathons focused on AI-assisted exploratory testing.

Participants can clone this repository, run the application locally, and test both the website UI and REST APIs using AI browser agents and manual exploratory testing.

## Technology Stack

| Layer      | Technology                          |
| ---------- | ----------------------------------- |
| Frontend   | React, Vite, TypeScript             |
| Backend    | Node.js, Express, TypeScript        |
| Database   | SQLite (local file)                 |
| API        | REST                                |
| Drag & drop (planned) | dnd-kit                   |

## Prerequisites

- [Node.js](https://nodejs.org/) **v20 or later**
- npm (comes with Node.js)

## Installation

From the repository root:

```bash
npm install
```

This installs dependencies for the root project, frontend, and backend (via npm workspaces).

## Starting the application

### Start both (recommended)

```bash
npm run dev
```

This starts the backend and frontend together.

### Start frontend only

```bash
npm run dev:frontend
```

### Start backend only

```bash
npm run dev:backend
```

## URLs

| Service  | URL                         |
| -------- | --------------------------- |
| Frontend | http://localhost:5173       |
| Backend  | http://localhost:3001       |
| Health   | http://localhost:3001/api/health |

## Project structure

```
travel-planner/
├── frontend/     # React + Vite + TypeScript UI
├── backend/      # Express + TypeScript REST API
├── database/     # SQLite database file location
└── docs/         # Workshop and project documentation
```

## Database

SQLite (via **better-sqlite3**) is stored locally at:

```
database/travel-planner.db
```

When the backend starts it will:

1. Create the database file if missing
2. Create tables if they do not exist
3. Insert seed data only when the database is empty (no duplicate seeds on restart)

### Tables

| Table          | Description                                      |
| -------------- | ------------------------------------------------ |
| `trips`        | Trips (name, dates, description)                 |
| `destinations` | Cities/countries belonging to a trip             |
| `days`         | Itinerary days for a trip (optional destination) |
| `activities`   | Activities on a day (`position` for ordering)    |

### Reset the database

To wipe local data and re-seed (stop the backend first if it is running):

```bash
npm run db:reset
```

This removes `database/travel-planner.db`, recreates all tables, and inserts the demo seed trips.