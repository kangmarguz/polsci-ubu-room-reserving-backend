git # Booking Room (vibe-workshop)

A simple NestJS-based API for room booking used in the vibe-workshop exercises. It provides authentication, room management, bookings, and user management backed by Prisma.

## Features

- JWT-based authentication
- CRUD for rooms and bookings
- PostgreSQL (or any supported) database via Prisma

## Prerequisites

- Node.js 18+ and npm
- A PostgreSQL (or other supported) database

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Create a `.env` file at the project root. At minimum set:

```
DATABASE_URL="postgresql://user:password@localhost:5432/dbname?schema=public"
JWT_SECRET=your_jwt_secret_here
```

3. Generate Prisma client and run migrations (development):

```bash
npx prisma generate
npx prisma migrate dev --name init
npx prisma studio
```

4. Run the app in development mode

```bash
npm run dev
```

The server default entry is `src/main.ts` which boots the NestJS app.

## Scripts

- `npm run dev` — start in development (usually using `ts-node` / Nest CLI)
- `npm run build` — compile to JavaScript
- `npm start` — run the compiled build

## Configuration / Environment

- `DATABASE_URL` — Prisma connection string
- `JWT_SECRET` — secret used to sign JWT tokens

Adjust other settings in `tsconfig.json`, `nest-cli.json`, or `prisma/schema.prisma` as needed.

## Project Structure (key files)

- `src/main.ts` — application bootstrap
- `src/app.module.ts` — root module
- `src/auth/` — authentication (JWT strategy, controllers, DTOs)
- `src/rooms/` — `rooms.controller.ts`, `rooms.service.ts`, DTOs
- `src/bookings/` — booking entities, controllers, services, DTOs
- `src/users/` — user entity and user management
- `src/prisma/` — `prisma.service.ts` and module (Prisma client wrapper)
- `prisma/schema.prisma` — Prisma schema and models

## API Endpoints (overview)

Authentication

- `POST /auth/login` — body: `{ email, password }` — returns JWT token

Rooms

- `GET /rooms` — list rooms
- `GET /rooms/:id` — get room
- `POST /rooms` — create room
- `PATCH /rooms/:id` — update room
- `DELETE /rooms/:id` — delete room

Bookings

- `GET /bookings` — list bookings
- `POST /bookings` — create a booking
- `PATCH /bookings/:id` — update booking
- `DELETE /bookings/:id` — cancel booking

Users

- `GET /users` — list users
- `POST /users` — create user

(See controller files under `src/` for exact DTOs and request shapes.)

## Examples

Login and use token in requests:

```bash
# login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'

# use token (replace $TOKEN)
curl http://localhost:3000/rooms -H "Authorization: Bearer $TOKEN"
```

## Notes on Prisma

- The Prisma client is used via `src/prisma/prisma.service.ts`.
- To inspect data visually use `npx prisma studio`.
- When changing `prisma/schema.prisma`, run `npx prisma migrate dev` and `npx prisma generate`.

## Tests

If you add tests, run them with your chosen test runner. There are no dedicated test scripts in `package.json` by default.

## Contributing

If you'd like changes to the README or prefer different examples, tell me which sections to expand (e.g., full API docs, example responses, Swagger, docker-compose).

---

Created for the `booking-room/server` workspace.
