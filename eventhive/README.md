# 🎉 EventHive – Event & Ticket Booking Platform API

A modular Express 5 + TypeScript backend for community events, seat-count ticket booking and role-based event organization. Raw SQL with the native `pg` Pool (no ORM), JWT auth, bcrypt hashing, Zod validation and centralized error handling.

- **Live URL:** `https://<your-deployment-url>`
- **Interview video:** `https://<your-video-link>`

## Tech stack
Node.js 22 · TypeScript (strict) · Express 5 · PostgreSQL (`pg` Pool, parameterized SQL) · bcrypt (10 rounds) · jsonwebtoken · Zod

## Architecture
Feature-based, layered: `route → controller → service → repository`.

```
src/
├── app.ts / server.ts
├── config/        env.ts, db.ts, init-db.ts (schema, auto-run on start)
├── middleware/    auth, validate, error
├── types/         express.d.ts (req.user)
├── utils/         app-error.ts, response.ts
└── modules/       auth/ event/ booking/
```

Notes: bookings and cancellations run in transactions with a row lock on the event (`SELECT … FOR UPDATE`), so seats can never be oversold. DB-level `CHECK`, `UNIQUE`, `NOT NULL` and FK constraints mirror the app rules; bookings cascade-delete with their event.

## Setup
```bash
npm install
cp .env.example .env     # fill in DATABASE_URL and JWT_SECRET
npm run dev              # development (tsx watch)
npm run build && npm start   # production
```
Tables are created automatically on startup (`CREATE TABLE IF NOT EXISTS`). You can also run `npm run db:init`.

### `.env.example`
```
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive?sslmode=require
JWT_SECRET=change_me_to_a_long_random_string
JWT_EXPIRES_IN=7d
```

## Deployment (Render / Railway)
Build command: `npm install && npm run build` · Start command: `npm start`. Set the four env vars. Use a NeonDB / Supabase / Aiven connection string for `DATABASE_URL`.

## Authentication
Protected endpoints accept `Authorization: Bearer <JWT>` or `Authorization: <JWT>`. JWT payload: `{ id, role }`. Missing/invalid/expired token → 401; wrong role → 403.

## Response format
```json
{ "success": true, "message": "...", "data": {} }
{ "success": false, "message": "Validation Error", "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }] }
```

## API endpoints
| # | Method | Path | Access | Success |
|---|--------|------|--------|---------|
| 1 | POST | `/api/v1/auth/signup` | Public | 201 |
| 2 | POST | `/api/v1/auth/login` | Public | 200 |
| 3 | POST | `/api/v1/events` | Organizer | 201 |
| 4 | GET | `/api/v1/events?search=` | Public | 200 |
| 5 | GET | `/api/v1/events/:id` | Public | 200 |
| 6 | PATCH | `/api/v1/events/:id` | Owner organizer | 200 |
| 7 | DELETE | `/api/v1/events/:id` | Owner organizer | 200 |
| 8 | POST | `/api/v1/bookings` | Attendee / Organizer | 201 |
| 9 | GET | `/api/v1/bookings` | Authenticated | 200 |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Booking owner | 200 |

### 1. Signup – `POST /api/v1/auth/signup`
Body: `{ "name", "email", "password", "role"?: "attendee" | "organizer" }` (role defaults to `attendee`).
Errors: 400 validation · 409 email already registered.

### 2. Login – `POST /api/v1/auth/login`
Body: `{ "email", "password" }` → `data: { token, user: { id, name, email, role } }`.
Errors: 400 validation · 401 invalid email or password.

### 3. Create event – `POST /api/v1/events`
Body: `{ "title", "description", "category", "date", "location", "total_seats", "price" }`. `organizer_id` comes from the token; `available_seats = total_seats`.
Errors: 400 · 401 · 403.

### 4. List events – `GET /api/v1/events`
Optional `?search=` (case-insensitive partial match on title or description). Newest first. Empty result → `data: []`.

### 5. Get event – `GET /api/v1/events/:id`
Includes `organizer: { id, name, email }`. Errors: 400 invalid id · 404.

### 6. Update event – `PATCH /api/v1/events/:id`
Any of `title, description, category, date, location, total_seats, price` (at least one). If `total_seats` changes, `available_seats = new_total − confirmed tickets sold` (400 if negative).
Errors: 400 · 401 · 403 · 404.

### 7. Delete event – `DELETE /api/v1/events/:id`
Blocked with 400 if any confirmed booking exists. Returns `data: null`.
Errors: 400 · 401 · 403 · 404.

### 8. Book tickets – `POST /api/v1/bookings`
Body: `{ "event_id", "tickets_booked" }`. Rules: 404 unknown event · 403 own event · 400 past event · 400 insufficient seats. `total_price = price × tickets_booked`.

### 9. My bookings – `GET /api/v1/bookings`
Own bookings, newest first, each with nested `event: { id, title, date, location }`.

### 10. Cancel booking – `PATCH /api/v1/bookings/:id/cancel`
404 not found · 403 not yours · 409 already cancelled · 400 event already passed. Seats are returned to the event.

## Interview video
Link: `https://<your-video-link>`
