# Database

SQLite database files for Travel Planner are stored in this directory.

## File location

| File                | Purpose                                         |
| ------------------- | ----------------------------------------------- |
| `travel-planner.db` | Main application database (created at runtime)  |

The database file is **not** committed to git. It is created automatically when the backend starts.

## Technology

- **SQLite** file database
- **better-sqlite3** Node.js driver (synchronous, simple for local workshops)

## Initialization

On backend start (`backend/src/db/`):

1. Open/create `travel-planner.db`
2. Enable foreign keys
3. `CREATE TABLE IF NOT EXISTS` for trips, destinations, days, activities
4. Seed demo data only if `trips` is empty

## Reset

From the repository root (stop the backend first):

```bash
npm run db:reset
```
