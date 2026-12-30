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
  D[("MongoDB Atlas")]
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
  F1 -->|HTTPS| F2["Project 2: booking API<br/>folder backend/<br/>MONGO_URI, JWT_SECRET"]
  F2 -->|TLS| DB[("MongoDB Atlas<br/>replica set")]
  G["GitHub repository"] -.->|"push = deploy"| F1 & F2
```

Secrets are stored only in the Vercel settings and in local env files that git ignores.

## Data model

```mermaid
erDiagram
  USER ||--o{ RESERVATION : makes
  EVENT ||--o{ RESERVATION : has
  USER {
    ObjectId _id PK
    string username UK "lowercase"
    string name
    string passwordHash "bcrypt, never returned"
    string role "student or staff"
  }
  EVENT {
    ObjectId _id PK
    string name
    string description
    string location
    date startTime "index"
    date endTime "after startTime"
    int totalSeats "min 1"
    int availableSeats "0 to totalSeats"
  }
  RESERVATION {
    ObjectId _id PK
    ObjectId event FK "index with status"
    ObjectId student FK "index with createdAt"
    int seats "min 1"
    string status "pending by default"
  }
```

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
  participant D as MongoDB
  S->>B: Reserve 2 seats
  B->>B: show the row at once (optimistic)
  B->>N: POST /api/bookings (cookie)
  N->>N: check role, validate
  N->>A: POST /api/v1/bookings (Bearer token, correlation ID)
  A->>D: decrease availableSeats by 2 if availableSeats >= 2
  alt enough seats
    D-->>A: updated event
    A->>D: create reservation
    A-->>N: 201
    N->>N: revalidatePath(event page)
    N-->>B: 201, refetch the list
  else not enough seats
    D-->>A: nothing matched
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
| `/resources`, `/staff`, `/api/*` | not cached | | |
| My reservations, event choices | TanStack Query in the browser | fresh for 10 seconds | every mutation invalidates both |

If the API is down, `/`, `/login` and the already built event pages keep working. The other pages show an error with a "Try again" button, and `/api/health` returns 503.

## Logging

Each line is JSON written by pino. The middleware takes `x-correlation-id` from the request, or creates a UUID, and puts it on the response and on the forwarded request. The Route Handlers, the API client and the booking API add it to their own lines, so one ID finds the whole request in both services. IDs with spaces, line breaks or more than 128 characters are replaced, so the header cannot be used to forge log lines.

ISR rebuilds are not part of a visitor's request, so their API lines have no correlation ID.
