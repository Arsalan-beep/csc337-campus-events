# CUI Campus Events

**Arsalan Khan, FA23-BCS-019**
CSC337 Advanced Web Technologies, Lab Final. Variant: last digit 9, 9 mod 4 = **1**, so Resource (A) = **Event**, Booking (B) = **Reservation**, and 409 = **no seats left**.

- Live site: _add the Vercel URL here_
- Health check: _add the Vercel URL here_ + `/api/health`

A Next.js frontend for the Campus Resource Booking Service, with the booking API from the midterm (corrected and moved to the exam's contract) in `backend/`.

## Run it

Needs Node.js 22.12 or newer. No database installation is needed: without a `MONGO_URI` the API starts a temporary MongoDB, which is downloaded on the first run and emptied when it stops.

```bash
npm install
npm run setup
npm run dev:all
```

Open http://localhost:3000 (the API runs on http://localhost:4000).

| User | Password | Role |
|---|---|---|
| `student1`, `student2` | `pass1234` | student |
| `staff1` | `pass1234` | staff |

To keep data between runs, put a MongoDB connection string in `backend/.env` as `MONGO_URI`.

## Test it

```bash
npx playwright install chromium
npm test
```

`npm test` runs the component and Route Handler tests (Jest), the API tests (Supertest) and the end-to-end tests (Playwright). Each part also runs alone: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`. Tests use their own ports and a temporary database.

## Where each requirement is

| Exam | Requirement | Where |
|---|---|---|
| Q1 | App Router, TypeScript, Tailwind | `src/app/`, `tsconfig.json`, `src/app/globals.css` |
| Q1 | `/`, `/resources`, `/resources/[id]`, `/dashboard` | `src/app/page.tsx`, `src/app/resources/`, `src/app/dashboard/page.tsx` |
| Q1 | Search and pagination | `src/app/resources/page.tsx` |
| Q1 | Custom 404 for an unknown id | `src/app/not-found.tsx`, `notFound()` in `src/app/resources/[id]/page.tsx` |
| Q1 | Navigation bar, footer with name and registration number | `src/app/layout.tsx`, `src/components/nav-bar.tsx`, `src/components/footer.tsx` |
| Q1 | SSG, ISR, SSR, Client Component, with reasons | [DECISIONS.md](DECISIONS.md), proof in `evidence/build.txt` |
| Q2a | Bookings with TanStack Query, loading and error states | `src/hooks/use-bookings.ts`, `src/components/booking-list.tsx` |
| Q2a | Optimistic create with rollback | `useCreateBooking` in `src/hooks/use-bookings.ts` |
| Q2a | 409 message next to the form | `src/components/booking-form.tsx`, `evidence/screenshots/10-conflict-409.png` |
| Q2b | NextAuth Credentials provider, role in the session | `src/lib/auth-options.ts` |
| Q2b | Middleware for `/dashboard` and `/staff` | `src/middleware.ts` |
| Q2b | Role checked again on the server | `src/app/staff/page.tsx`, `src/app/api/staff/bookings/[id]/status/route.ts` |
| Q3 | Component tests | `tests/booking-form.test.tsx`, `tests/resource-card.test.tsx` |
| Q3 | Playwright test | `e2e/booking.spec.ts` |
| Q3 | Test output | `evidence/tests.png` |
| Q4 | Health check, 200 / 503 | `src/app/api/health/route.ts`, `evidence/health.txt` |
| Q4 | pino, correlation ID | `src/middleware.ts`, `src/lib/route.ts`, `src/lib/logger.ts`, `evidence/logs.txt` |
| Q4 | Deployment | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

More detail: [architecture and data model](docs/ARCHITECTURE.md), [API contract and RBAC matrix](docs/API_CONTRACT.md).

## What was corrected from the midterm

| Midterm problem | Now |
|---|---|
| Two students could take the same last seat (read, then save) | The check and the decrement are one database operation. Test: 20 requests at once for 1 seat, exactly one 201 |
| Changing `totalSeats` did not change the available seats | Calculated from the seats already reserved, or 409 if the new total is too small |
| Anybody could register as admin | No public registration. Accounts are created by the seed |
| Students could not list their own reservations | `GET /api/v1/bookings/mine` |
| Two cancel requests could return the seats twice | The old status is part of the update filter |
| A completed reservation gave its seats back | Only a cancelled one does |
| A malformed id returned 500 | 404 |
| No RBAC matrix, thin API contract and diagrams | `docs/` |

Redis and Socket.IO from the midterm are not used here: the final paper does not ask for live events, Vercel functions do not keep sockets open, and Next.js ISR now caches the event pages.

## Known limits

- The seat count and the reservation are two documents. If creating the reservation fails, the seats are given back, but a server crash exactly between the two steps would leave them blocked. A MongoDB transaction would close this gap.
- There is no limit on login attempts.
- The staff table shows the newest 200 reservations.
- The test accounts and their password are public because the exam requires them.
