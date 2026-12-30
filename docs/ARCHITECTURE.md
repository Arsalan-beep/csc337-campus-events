# Architecture

## Application

```mermaid
flowchart LR
  B["Browser<br/>Client Components<br/>TanStack Query"]
  subgraph W["Next.js on Vercel"]
    M["middleware.ts<br/>correlation ID, access check"]
    P["Pages<br/>SSG / ISR / SSR"]
    R["Route Handlers<br/>/api/bookings, /api/staff,<br/>/api/resources, /api/health"]
    N["NextAuth<br/>/api/auth"]
    C["lib/api.ts<br/>the only API client"]
  end
  subgraph A["Booking API (Express) on Vercel"]
    X["/api/v1/auth<br/>/api/v1/resources<br/>/api/v1/bookings"]
  end
  D[("Vercel Blob<br/>private store")]
  B -->|"cookie"| M
  M --> P & R & N
  P & R & N --> C
  C -->|"Bearer token<br/>x-correlation-id"| X
  X --> D
```

The browser never talks to the booking API and never sees the access token.

## Infrastructure

```mermaid
flowchart TB
  U["Users"] -->|HTTPS| V["Vercel CDN<br/>static files, SSG and ISR pages"]
  V --> F1["Project 1: website<br/>root of the repository<br/>API_BASE_URL, NEXTAUTH_SECRET"]
  F1 -->|HTTPS| F2["Project 2: booking API<br/>folder backend/<br/>JWT_SECRET"]
  F2 -->|HTTPS| DB[("Vercel Blob<br/>private store: data.json")]
  G["GitHub repository"] -.->|"source of each deployment"| F1 & F2
```

Secrets are stored only in the Vercel settings and in local env files that git ignores.

## Data model

```mermaid
erDiagram
  USER ||--o{ RESERVATION : makes
  EVENT ||--o{ RESERVATION : has
  USER {
    string username PK
    string name
    string passwordHash "bcrypt, never returned"
    string role "student or staff"
  }
  EVENT {
    string id PK
    string name
    string category "one of five"
    string description
    string location
    date startTime
    date endTime "after startTime"
    int totalSeats "min 1"
  }
  RESERVATION {
    string id PK "UUID"
    string eventId FK
    string student FK "username"
    int seats "min 1"
    string status "pending at first"
    date createdAt
  }
```

`availableSeats` is not stored. It is `totalSeats` minus the seats of all reservations that are not cancelled, so it can never disagree with them.

## Storage

Events and reservations are one JSON document, `data.json`, in a private Vercel Blob store. Accounts are a fixed list in `backend/src/users.js`. Locally and in tests the same document is kept in memory.

```mermaid
flowchart LR
  L["Load the document<br/>and its version (ETag)"] --> C{"Rule broken?"}
  C -->|yes| E["409, nothing saved"]
  C -->|no| S{"Save only if the<br/>version is unchanged"}
  S -->|saved| K["201"]
  S -->|"changed by somebody else"| L
```

Two students asking for the last seat at the same moment load the same version. Only the first save is accepted. The second one starts again, sees no seats left, and gets 409. `backend/tests/store.test.js` proves this with two servers and 20 students.

## Reservation status

```mermaid
stateDiagram-v2
  [*] --> pending: student reserves (seats taken)
  pending --> confirmed: staff
  confirmed --> completed: staff
  pending --> cancelled: staff or owner (seats returned)
  confirmed --> cancelled: staff or owner (seats returned)
  completed --> [*]
  cancelled --> [*]
```

## Creating a reservation

```mermaid
sequenceDiagram
  actor S as Student
  participant B as Browser
  participant N as Next.js
  participant A as Booking API
  participant D as Vercel Blob
  S->>B: Reserve 2 seats
  B->>B: show the row at once (optimistic)
  B->>N: POST /api/bookings (cookie)
  N->>N: check role, validate
  N->>A: POST /api/v1/bookings (Bearer token, correlation ID)
  A->>D: load data and version
  D-->>A: data, version 7
  alt enough seats
    A->>D: save with the reservation, only if still version 7
    D-->>A: saved
    A-->>N: 201
    N->>N: revalidatePath(event page)
    N-->>B: 201, refetch the list
  else not enough seats
    A-->>N: 409 with message
    N-->>B: 409 with message
    B->>B: remove the row, show the message
  end
```

## Caching

| Data | Cached where | How long | Refreshed by |
|---|---|---|---|
| `/`, `/login`, `/forbidden` | CDN | until the next deployment | deployment |
| `/resources/[id]` | Next.js ISR | 60 seconds | time, or `revalidatePath` after a booking, a cancellation or a status change |
| `/resources`, `/staff`, `/api/*` | not cached. An open `/staff` renders again every 30 seconds | | |
| My reservations, live seats | TanStack Query in the browser | asked again every 20 seconds while the tab is visible | every mutation invalidates both |

If the API is down, `/`, `/login` and the already built event pages keep working. The other pages show an error with a "Try again" button, and `/api/health` returns 503.

## Logging

Each line is JSON written by pino. The middleware takes `x-correlation-id` from the request, or creates a UUID, and puts it on the response and on the forwarded request. The Route Handlers, the API client and the booking API add it to their own lines, so one ID finds the whole request in both services. IDs with spaces, line breaks or more than 128 characters are replaced, so the header cannot be used to forge log lines.

ISR rebuilds are not part of a visitor's request, so their API lines have no correlation ID.
