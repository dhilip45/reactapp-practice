# Changelog - Registration Client

All notable changes to the frontend application are documented in this file.

## [1.0.0] - 2026-11-27

### Added
- React + Vite registration portal (`src/App.jsx`, `src/main.jsx`, `src/App.css`)
- Registration form with client-side validation for Full Name, Email, Phone, Date of Birth, Gender, Course / Department, and Address
- Live registrations table with Refresh, Edit, and Delete actions
- Relative `/api/registrations` and `/api/health` Fetch API integration
- Multi-stage `Dockerfile` (`node:22-alpine` builder + `nginx:alpine` runtime)
- `nginx.conf` with SPA `try_files` fallback and `/api/` reverse proxy to `http://backend:5000`
