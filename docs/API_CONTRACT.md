# API contract

Base path `/api/v1`. JSON in and out. Protected endpoints need `Authorization: Bearer <accessToken>`.

Rows marked **exam** are the contract from the exam paper. The others come from the midterm rules.

| Method | URI | Who | Success | Errors | |
|---|---|---|---|---|---|
| POST | `/auth/login` | public | 200 | 401, 422 | **exam** |
| GET | `/resources?page=&limit=&q=` | public | 200 | | **exam**, plus optional `category`, `available=true`, `sort=seats` |
| GET | `/resources/:id` | public | 200 | 404 | **exam** |
| POST | `/bookings` | student | 201 | 401, 403, 404, **409**, 422 | **exam** |
| GET | `/bookings/mine` | student | 200 | 401, 403 | **exam** |
| PATCH | `/bookings/:id/status` | staff | 200 | 401, 403, 404, 409, 422 | **exam** |
| PATCH | `/bookings/:id/cancel` | student, own only | 200 | 401, 403, 404, 409 | |
| GET | `/bookings` | staff | 200 | 401, 403 | |
| GET | `/resources/:id/bookings` | staff | 200 | 401, 403, 404 | |
| POST | `/resources` | staff | 201 | 401, 403, 422 | |
| PUT | `/resources/:id` | staff | 200 | 401, 403, 404, 409, 422 | |
| DELETE | `/resources/:id` | staff | 204 | 401, 403, 404, 409 | |

## RBAC matrix

| Action | Guest | Student | Staff |
|---|---|---|---|
| Browse and search events | yes | yes | yes |
| Create, change, delete events | 401 | 403 | yes |
| Create a reservation | 401 | yes | 403 |
| List own reservations | 401 | yes | 403 |
| Cancel a reservation | 401 | own only, otherwise 404 | through the status change |
| List all reservations, or those of one event | 401 | 403 | yes |
| Confirm, complete, cancel any reservation | 401 | 403 | yes |
| Page `/dashboard` | to `/login` | yes | link to `/staff` |
| Page `/staff` | to `/login` | to `/forbidden` | yes |

Another student's reservation returns 404, not 403, so its existence is not revealed.

## Bodies

**POST /auth/login**

```json
{ "username": "student1", "password": "pass1234" }
```

```json
{
  "accessToken": "<JWT, valid for 2 hours>",
  "user": { "id": "student1", "username": "student1", "name": "Student One", "role": "student" }
}
```

**GET /resources?page=1&limit=10&q=git** (`limit` is at most 100, `q` searches name, place and description)

```json
{
  "data": [
    {
      "id": "...",
      "name": "Git and GitHub Basics",
      "category": "workshop",
      "description": "...",
      "location": "Computer Lab 2",
      "startTime": "2027-03-03T04:00:00.000Z",
      "endTime": "2027-03-03T07:00:00.000Z",
      "totalSeats": 30,
      "availableSeats": 28
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

`GET /resources/:id` returns one such object. `category` is `talk`, `workshop`, `competition`, `career` or `community`. `POST` and `PUT /resources` take the same fields without `id` and `availableSeats`.

**POST /bookings**

```json
{ "resourceId": "...", "seats": 2 }
```

```json
{
  "id": "...",
  "resourceId": "...",
  "resource": { "name": "Git and GitHub Basics", "category": "workshop", "location": "Computer Lab 2", "startTime": "...", "endTime": "..." },
  "seats": 2,
  "status": "pending",
  "createdAt": "..."
}
```

Booking lists return `{ "data": [ ... ] }`. For staff, each booking also has `"student": { "username", "name" }`.

**PATCH /bookings/:id/status**

```json
{ "status": "confirmed" }
```

Allowed: `pending` to `confirmed` or `cancelled`, `confirmed` to `completed` or `cancelled`.

## Errors

Every error has the same shape. `message` is written for the user and `details` is optional.

```json
{
  "error": "NO_SEATS_LEFT",
  "message": "Not enough seats left for \"Final Year Project Clinic\": you asked for 2, only 1 available",
  "details": { "availableSeats": 1 }
}
```

| Status | `error` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | the body is not valid JSON |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` | no token, expired token, wrong login |
| 403 | `FORBIDDEN` | logged in with the wrong role |
| 404 | `NOT_FOUND` | unknown id |
| 409 | `NO_SEATS_LEFT` | the booking rule of variant 1 |
| 409 | `INVALID_STATUS_CHANGE`, `CAPACITY_CONFLICT`, `EVENT_IN_USE` | backward status, total below reserved, deleting a reserved event |
| 422 | `VALIDATION_ERROR`, `EVENT_STARTED` | missing or wrong fields, event already started |
| 503 | `SERVICE_UNAVAILABLE`, `BUSY` | the storage cannot be reached, or too many bookings at the same moment |

Every response carries `x-correlation-id`.
