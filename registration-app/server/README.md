# Registration Server (Node.js + Express + MySQL 8)

This is the application/API tier of the Three-Tier Registration Application. It exposes RESTful endpoints for managing user registrations and persists records in MySQL 8 using `mysql2/promise`.

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Checks server and MySQL connectivity |
| `POST` | `/api/registrations` | Validates and saves a new registration |
| `GET` | `/api/registrations` | Retrieves all registrations (newest first) |
| `GET` | `/api/registrations/:id` | Retrieves a single registration by ID |
| `PUT` | `/api/registrations/:id` | Validates and updates an existing registration |
| `DELETE` | `/api/registrations/:id` | Deletes a registration by ID |

## Database Behavior

- Connects using environment variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
- Retries the MySQL connection automatically on startup (up to 15 attempts, 3 seconds apart) in case the database is still initializing.
- Automatically creates the `registrations` table if it does not already exist.
- Uses parameterized SQL queries (`?` placeholders) to prevent SQL injection.
- Listens on `0.0.0.0:5000`.

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express server port |
| `DB_HOST` | `mysql` | MySQL service hostname |
| `DB_PORT` | `3306` | MySQL TCP port |
| `DB_NAME` | `registration_db` | Target database name |
| `DB_USER` | `registration_user` | Non-root MySQL user |
| `DB_PASSWORD` | `""` | MySQL user password |

## Local Development (Without Docker)

```bash
npm install
npm start
```
