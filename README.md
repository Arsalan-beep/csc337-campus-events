# CUI Campus Events

**Arsalan Khan, FA23-BCS-019**
CSC337 Advanced Web Technologies, Lab Final. Variant: last digit 9, 9 mod 4 = **1**, so Resource (A) = **Event**, Booking (B) = **Reservation**, and 409 = **no seats left**.

- Live site: https://campus-events-fa23-bcs-019.vercel.app
- Health check: https://campus-events-fa23-bcs-019.vercel.app/api/health
- Booking API: https://campus-events-api-fa23-bcs-019.vercel.app/api/v1/resources

A Next.js frontend for the Campus Resource Booking Service, with the booking API from the midterm (corrected and moved to the exam's contract) in `backend/`.

![Event page with the seat map](evidence/screenshots/04-event-seat-map.png)

## What you can do

- **Everyone:** search events while typing, filter by category, hide full events, sort, see a countdown and live seats, add an event to a calendar, share it, switch between light and dark.
- **Students:** choose seats by clicking or dragging on a seat map, see the reservation at once, follow its status without reloading, cancel it.
- **Staff:** confirm, complete and cancel reservations, search and filter them, create, change and delete events.

## Run it

Needs Node.js 22.12 or newer. No database is needed: on your computer the API keeps its data in memory, so every start begins with the same sample events and no reservations.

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

## Test it

```bash
npx playwright install chromium
npm test
```

`npm test` runs the component and Route Handler tests (Jest), the API tests (Supertest) and the end-to-end tests (Playwright). Each part also runs alone: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`. Tests use their own ports and never touch the live data.

## Where each requirement is

| Exam | Requirement | Where |
|---|---|---|
| Q1 | App Router, TypeScript, Tailwind | `src/app/`, `tsconfig.json`, `src/app/globals.css` |
| Q1 | `/`, `/resources`, `/resources/[id]`, `/dashboard` | `src/app/page.tsx`, `src/app/resources/`, `src/app/dashboard/page.tsx` |
| Q1 | Search and pagination | `src/app/resources/page.tsx`, `src/components/resource-browser.tsx` |
| Q1 | Custom 404 for an unknown id | `src/app/not-found.tsx`, `notFound()` in `src/app/resources/[id]/page.tsx` |
| Q1 | Navigation bar, footer with name and registration number | `src/app/layout.tsx`, `src/components/nav-bar.tsx`, `src/components/footer.tsx` |
| Q1 | SSG, ISR, SSR, Client Component, with reasons | [DECISIONS.md](DECISIONS.md), proof in `evidence/build.txt` |
| Q2a | Bookings with TanStack Query, loading and error states | `src/hooks/use-bookings.ts`, `src/components/booking-list.tsx` |
| Q2a | Optimistic create with rollback | `useCreateBooking` in `src/hooks/use-bookings.ts` |
| Q2a | 409 message next to the form | `src/components/booking-form.tsx`, `evidence/screenshots/09-conflict-409.png` |
| Q2b | NextAuth Credentials provider, role in the session | `src/lib/auth-options.ts` |
| Q2b | Middleware for `/dashboard` and `/staff` | `src/middleware.ts` |
| Q2b | Role checked again on the server | `src/app/staff/page.tsx`, all handlers in `src/app/api/staff/` |
| Q3 | Component tests (the other files in `tests/` are extra) | `tests/booking-form.test.tsx`, `tests/resource-card.test.tsx` |
| Q3 | Playwright test | `e2e/booking.spec.ts` |
| Q3 | Test output | `evidence/tests.png` |
| Q4 | Health check, 200 / 503 | `src/app/api/health/route.ts`, `evidence/health.txt` |
| Q4 | pino, correlation ID | `src/middleware.ts`, `src/lib/route.ts`, `src/lib/logger.ts`, `evidence/logs.txt` |
| Q4 | Deployment | [live site](https://campus-events-fa23-bcs-019.vercel.app), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), `evidence/live/` |

More detail: [architecture and data model](docs/ARCHITECTURE.md), [API contract and RBAC matrix](docs/API_CONTRACT.md).

## What was corrected from the midterm

| Midterm problem | Now |
|---|---|
| Two students could take the same last seat (read, then save) | A change is saved only if the data is still the version it was based on, otherwise it starts again. Test: 20 requests at once for 1 seat, exactly one 201 |
| Changing `totalSeats` did not change the available seats | The available seats are calculated from the reservations, or 409 if the new total is too small |
| Anybody could register as admin | No public registration. The accounts are a fixed list |
| Students could not list their own reservations | `GET /api/v1/bookings/mine` |
| Two cancel requests could return the seats twice | Only a reservation that is not cancelled yet can be cancelled, and seats are counted, not added back |
| A completed reservation gave its seats back | Only a cancelled one does |
| A malformed id returned 500 | 404 |
| No RBAC matrix, thin API contract and diagrams | `docs/` |

MongoDB is replaced by one JSON document in a private Vercel Blob store. The amount of data is small, it needs no separate database account, and a booking and its seats are always saved together. [Architecture](docs/ARCHITECTURE.md#storage) explains how it stays correct.

Redis and Socket.IO from the midterm are not used here. Vercel functions do not keep sockets open, so open pages ask for changes every 20 to 30 seconds instead, and Next.js ISR caches the event pages.

## Known limits

- All data is one document that is read and written as a whole. That suits a campus catalogue with some hundreds of reservations. With thousands, or many bookings every second, a database is the right choice; only `backend/src/store.js` and the code that calls it would change.
- There is no limit on login attempts.
- The test accounts and their password are public because the exam requires them.
