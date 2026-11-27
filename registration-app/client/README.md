# Registration Client (React + Vite + Nginx)

This is the presentation tier of the Three-Tier Registration Application. It provides a responsive registration form and live user directory built with React and Vite, served in production by Nginx.

## Features

- Responsive registration form with 7 fields:
  - Full Name
  - Email Address
  - Phone Number
  - Date of Birth
  - Gender
  - Course / Department
  - Address
- Client-side validation for required fields, email format, phone number format (7-15 digits), and non-future birth dates
- Live API connection indicator (`GET /api/health`)
- Full CRUD integration using relative `/api/...` URLs:
  - Create registration (`POST /api/registrations`)
  - View all registrations (`GET /api/registrations`) with manual Refresh button
  - Edit existing registration (`PUT /api/registrations/:id`)
  - Delete registration (`DELETE /api/registrations/:id`)
- Zero mock data; all state comes directly from the Express + MySQL backend

## Container Architecture

- **Build stage (`node:22-alpine`)**: Installs dependencies with `npm ci` and runs `npm run build` to produce static assets in `dist/`.
- **Runtime stage (`nginx:alpine`)**: Serves `dist/` on port `80`, handles React SPA routing via `try_files`, and reverse-proxies `/api/` requests to `http://backend:5000` using Docker's internal DNS resolver (`127.0.0.11`).

## Local Development (Without Docker)

```bash
npm install
npm run dev
```

In development mode, `vite.config.js` proxies `/api` requests to `http://localhost:5000`.
