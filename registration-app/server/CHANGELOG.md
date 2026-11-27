# Changelog - Registration Server

All notable changes to the backend API are documented in this file.

## [1.0.0] - 2026-11-27

### Added
- Express server entrypoint (`index.js`) listening on `0.0.0.0:5000` with graceful shutdown
- MySQL 8 connection pool, startup retry loop, health check, and automatic `registrations` table creation (`config/database.js`)
- Parameterized REST CRUD routes (`routes/registrationRoutes.js`) with input validation and structured error responses
- Production `Dockerfile` based on `node:22-alpine`
