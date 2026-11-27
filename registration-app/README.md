# Three-Tier Registration Application with Docker Compose

A beginner-friendly, production-structured **Three-Tier Web Application** containerized with **Docker** and **Docker Compose** (compatible with standalone **Docker Compose 1.29.2**).

## 1. Project Architecture

```text
+-------------------+        HTTP :3000 -> :80        +-----------------------------------+
|                   | ------------------------------> |  frontend (registration-frontend) |
|   User Browser    |                                 |  Nginx serving React + Vite build |
|                   | <------------------------------ |  Proxies /api/* -> backend:5000   |
+-------------------+                                 +-----------------------------------+
                                                                        |
                                                       Docker Bridge    | http://backend:5000
                                                       Network DNS      v
+-------------------+        mysql2/promise :3306     +-----------------------------------+
|                   | <------------------------------ |  backend (registration-backend)   |
|  mysql_data Vol.  |                                 |  Node.js 22 Alpine + Express API  |
|  (Persistent)     | <=====>  mysql:8.0              |  Auto-creates table & retries DB  |
+-------------------+          (registration-mysql)   +-----------------------------------+
```

- **Tier 1 — Presentation (`frontend` / `registration-frontend`)**: Multi-stage Docker image that compiles the React + Vite app and serves static assets via Nginx on container port `80` (mapped to host port `3000`). The browser only calls relative URLs (`/api/registrations`, `/api/health`), and Nginx proxies `/api/` traffic internally to `http://backend:5000`.
- **Tier 2 — Application (`backend` / `registration-backend`)**: Node.js 22 Alpine running Express on `0.0.0.0:5000`. Connects to `mysql:3306` using `mysql2/promise` with a non-root MySQL user, retries until MySQL is ready, creates the `registrations` table automatically, and validates all payloads.
- **Tier 3 — Database (`mysql` / `registration-mysql`)**: Official `mysql:8.0` container persisting data in the `mysql_data` Docker named volume, exposing a health check so the backend waits until MySQL is ready.

## 2. Folder Structure

```text
registration-app/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── App.css
│   ├── public/
│   │   └── favicon.svg
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── package-lock.json
│   ├── nginx.conf
│   ├── Dockerfile
│   ├── README.md
│   └── CHANGELOG.md
│
├── server/
│   ├── config/
│   │   └── database.js
│   ├── routes/
│   │   └── registrationRoutes.js
│   ├── index.js
│   ├── package.json
│   ├── package-lock.json
│   ├── Dockerfile
│   ├── README.md
│   └── CHANGELOG.md
│
├── docker-compose.yaml
├── .env.example
├── .dockerignore
└── README.md
```

## 3. Prerequisites

- **Docker Engine** (20.10+)
- **Docker Compose** standalone `1.29.2` (`docker-compose`) or Compose v2 (`docker compose`)
- Ports `3000`, `5000`, and `3306` available on the host

## 4. Environment Setup

Create your `.env` file from `.env.example` and replace the placeholder passwords before starting the stack:

```bash
cp .env.example .env
```

Example `.env` values:

```env
MYSQL_ROOT_PASSWORD=StrongRootPass_ChangeMe123
MYSQL_DATABASE=registration_db
MYSQL_USER=registration_user
MYSQL_PASSWORD=StrongAppPass_ChangeMe123
```

> **Security Note:** Never commit `.env` to Git. The backend connects using `MYSQL_USER` and `MYSQL_PASSWORD` (the non-root application user), not `root`.

## 5. Docker Compose Build and Run Commands

Using Docker Compose standalone (`docker-compose` 1.29.2):

```bash
# Build all images and start containers in detached mode
docker-compose up --build -d
```

If you need to rebuild from scratch without cache:

```bash
docker-compose build --no-cache
docker-compose up -d
```

## 6. Container Status Commands

```bash
# Check container states and health status
docker-compose ps

# Inspect raw Docker container status
docker ps -a
```

Wait until `registration-mysql` shows `(healthy)` and both `registration-backend` and `registration-frontend` show `Up`.

## 7. Log Checking Commands

```bash
# Follow logs for all services
docker-compose logs -f

# Check logs for a specific service
docker-compose logs -f mysql
docker-compose logs -f backend
docker-compose logs -f frontend
```

## 8. Application URLs

- **Frontend URL (via Nginx):** `http://localhost:3000`
- **Backend Health URL (direct):** `http://localhost:5000/api/health`
- **Backend Health URL (proxied via Nginx):** `http://localhost:3000/api/health`

## 9. MySQL Access & SQL Verification Commands

Load your `.env` variables or supply your `MYSQL_USER` / `MYSQL_PASSWORD`:

```bash
# Open an interactive MySQL shell as the application user
docker exec -it registration-mysql mysql -u registration_user -p registration_db
```

Once inside the MySQL prompt, run:

```sql
SHOW TABLES;
DESCRIBE registrations;
SELECT id, full_name, email, phone, date_of_birth, gender, course, address, created_at
FROM registrations
ORDER BY id DESC;
```

One-liner from the host terminal (non-interactive):

```bash
docker exec registration-mysql mysql -u registration_user -pStrongAppPass_ChangeMe123 -D registration_db -e "SELECT * FROM registrations;"
```

## 10. End-to-End API Verification (Optional CLI Tests)

```bash
# 1. Health check through Nginx
curl -i http://localhost:3000/api/health

# 2. Create a registration
curl -i -X POST http://localhost:3000/api/registrations \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Ada Lovelace",
    "email": "ada@example.com",
    "phone": "+1 555-010-2020",
    "date_of_birth": "1998-12-10",
    "gender": "Female",
    "course": "Computer Science",
    "address": "10 Downing Lane, London"
  }'

# 3. List all registrations
curl -s http://localhost:3000/api/registrations

# 4. Update registration #1
curl -i -X PUT http://localhost:3000/api/registrations/1 \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Ada Lovelace",
    "email": "ada.lovelace@example.com",
    "phone": "+1 555-010-2020",
    "date_of_birth": "1998-12-10",
    "gender": "Female",
    "course": "Data Science & AI",
    "address": "10 Downing Lane, London"
  }'

# 5. Delete registration #1
curl -i -X DELETE http://localhost:3000/api/registrations/1
```

## 11. Stop and Restart Commands

```bash
# Stop containers (preserves MySQL data in the mysql_data named volume)
docker-compose down

# Restart existing containers
docker-compose restart

# Stop and REMOVE database volume (deletes all stored MySQL data!)
docker-compose down -v
```

## 12. Troubleshooting Common Docker Errors

| Issue / Error | Likely Cause | Fix |
| :--- | :--- | :--- |
| `ERROR: Version in "./docker-compose.yaml" is unsupported` | Old `docker-compose` binary (< 1.27) | `docker-compose.yaml` uses `version: "2.4"`, which is supported by Docker Compose `1.29.2`. Upgrade if older. |
| `registration-mysql` stays `unhealthy` or backend fails with `Access denied for user` | `.env` changed after `mysql_data` volume was already initialized | MySQL only creates `MYSQL_USER` on an empty data directory. Reset the volume with `docker-compose down -v` and run `docker-compose up -d`. |
| `502 Bad Gateway` from Nginx on `/api/...` | `registration-backend` is still starting or crashed | Check `docker-compose logs backend`. Verify MySQL is healthy and `.env` matches. |
| `port is already allocated` on `3000`, `5000`, or `3306` | Another local service (like host MySQL) is using the port | Stop the conflicting service or update the left side of `ports:` in `docker-compose.yaml` (e.g. `"3307:3306"`). |
| `ECONNREFUSED mysql:3306` in backend logs | Backend started before MySQL finished initializing | Normal during first boot; `server/config/database.js` automatically retries up to 15 times every 3 seconds. |
| Changes to `.env` or code are not reflected | Old containers or cached layers | Run `docker-compose up --build -d` to rebuild and recreate containers. |
