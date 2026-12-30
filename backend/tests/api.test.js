const { before, describe, test } = require("node:test");
const { expect } = require("expect");
const request = require("supertest");

process.env.JWT_SECRET = "test-secret";
process.env.LOG_LEVEL = "silent";
// Never the real store: without these the API keeps its data in memory.
process.env.BLOB_STORE_ID = "";
process.env.BLOB_READ_WRITE_TOKEN = "";
process.env.VERCEL = "";

const app = require("../src/app");

const login = async (username) => {
  const res = await request(app).post("/api/v1/auth/login").send({ username, password: "pass1234" });
  return `Bearer ${res.body.accessToken}`;
};
const as = (token) => ({
  get: (path) => request(app).get(`/api/v1${path}`).set("Authorization", token),
  post: (path, body) => request(app).post(`/api/v1${path}`).set("Authorization", token).send(body),
  put: (path, body) => request(app).put(`/api/v1${path}`).set("Authorization", token).send(body),
  patch: (path, body) => request(app).patch(`/api/v1${path}`).set("Authorization", token).send(body),
  delete: (path) => request(app).delete(`/api/v1${path}`).set("Authorization", token),
});

let student, student2, staff;
const eventBody = (totalSeats) => ({
  name: "Test event",
  category: "talk",
  startTime: new Date(Date.now() + 86_400_000).toISOString(),
  endTime: new Date(Date.now() + 90_000_000).toISOString(),
  totalSeats,
});
const createEvent = async (seats) => (await staff.post("/resources", eventBody(seats))).body;
const seatsLeft = async (id) => (await request(app).get(`/api/v1/resources/${id}`)).body.availableSeats;

before(async () => {
  student = as(await login("student1"));
  student2 = as(await login("student2"));
  staff = as(await login("staff1"));
});

describe("auth", () => {
  test("login returns accessToken and the user with a role", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ username: "staff1", password: "pass1234" });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ username: "staff1", role: "staff" });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });
  test("wrong password is 401, missing fields are 422", async () => {
    const wrong = await request(app).post("/api/v1/auth/login").send({ username: "staff1", password: "x" });
    expect(wrong.status).toBe(401);
    expect((await request(app).post("/api/v1/auth/login").send({})).status).toBe(422);
  });
  test("nobody can register themselves as staff", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({ username: "x", password: "y", role: "staff" });
    expect(res.status).toBe(404);
  });
});

describe("resources", () => {
  test("list is public and paginated", async () => {
    const res = await request(app).get("/api/v1/resources?page=2&limit=5");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.meta).toMatchObject({ page: 2, limit: 5 });
    expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 5));
  });
  test("q searches, and special characters are matched literally", async () => {
    const hit = await request(app).get("/api/v1/resources?q=bootcamp");
    expect(hit.body.data.map((e) => e.name)).toEqual(["Web Development Bootcamp"]);
    expect((await request(app).get("/api/v1/resources?q=.*")).body.data).toEqual([]);
  });
  test("category, available and sort narrow and order the list", async () => {
    const list = async (query) => (await request(app).get(`/api/v1/resources?limit=100&${query}`)).body.data;
    const careers = await list("category=career");
    expect(careers).toHaveLength(3);
    expect(careers.every((e) => e.category === "career")).toBe(true);

    const full = await createEvent(1);
    await student.post("/bookings", { resourceId: full.id, seats: 1 });
    expect((await list("")).map((e) => e.id)).toContain(full.id);
    expect((await list("available=true")).map((e) => e.id)).not.toContain(full.id);

    const seats = (await list("sort=seats")).map((e) => e.availableSeats);
    expect(seats).toEqual(seats.toSorted((a, b) => b - a));
  });
  test("an unknown category is 422", async () => {
    expect((await staff.post("/resources", { ...eventBody(5), category: "party" })).status).toBe(422);
  });
  test("unknown ids are 404", async () => {
    expect((await request(app).get("/api/v1/resources/abc")).status).toBe(404);
  });
  test("only staff can create", async () => {
    expect((await request(app).post("/api/v1/resources").send(eventBody(5))).status).toBe(401);
    expect((await student.post("/resources", eventBody(5))).status).toBe(403);
    expect((await staff.post("/resources", eventBody(5))).status).toBe(201);
  });
  test("changing totalSeats keeps the reserved seats reserved", async () => {
    const event = await createEvent(10);
    await student.post("/bookings", { resourceId: event.id, seats: 6 });
    const bigger = await staff.put(`/resources/${event.id}`, eventBody(20));
    expect(bigger.body).toMatchObject({ totalSeats: 20, availableSeats: 14 });
    expect((await staff.put(`/resources/${event.id}`, eventBody(2))).status).toBe(409);
  });
  test("end before start is 422", async () => {
    const body = { ...eventBody(5), endTime: "2020-01-01T00:00:00Z" };
    expect((await staff.post("/resources", body)).status).toBe(422);
  });
  test("an event with reservations cannot be deleted", async () => {
    const event = await createEvent(3);
    expect((await staff.delete(`/resources/${(await createEvent(3)).id}`)).status).toBe(204);
    await student.post("/bookings", { resourceId: event.id, seats: 1 });
    expect((await staff.delete(`/resources/${event.id}`)).status).toBe(409);
  });
});

describe("bookings", () => {
  test("201 for a student, 401 for guests, 403 for staff, 422 when invalid", async () => {
    const event = await createEvent(5);
    const body = { resourceId: event.id, seats: 2 };
    const created = await student.post("/bookings", body);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ resourceId: event.id, seats: 2, status: "pending" });
    expect(await seatsLeft(event.id)).toBe(3);
    expect((await request(app).post("/api/v1/bookings").send(body)).status).toBe(401);
    expect((await staff.post("/bookings", body)).status).toBe(403);
    expect((await student.post("/bookings", { resourceId: event.id, seats: 0 })).status).toBe(422);
    expect((await student.post("/bookings", { seats: 1 })).status).toBe(422);
  });
  test("409 with a readable message when there are not enough seats", async () => {
    const event = await createEvent(2);
    const res = await student.post("/bookings", { resourceId: event.id, seats: 3 });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: "NO_SEATS_LEFT", details: { availableSeats: 2 } });
    expect(res.body.message).toMatch(/only 2 available/);
  });
  test("20 simultaneous requests for 1 seat: exactly one wins", async () => {
    const event = await createEvent(1);
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        (i % 2 ? student : student2).post("/bookings", { resourceId: event.id, seats: 1 }),
      ),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(19);
    expect(await seatsLeft(event.id)).toBe(0);
  });
  test("students see and cancel only their own bookings", async () => {
    const event = await createEvent(5);
    const { body: mine } = await student.post("/bookings", { resourceId: event.id, seats: 1 });
    const ids = async (who) => (await who.get("/bookings/mine")).body.data.map((b) => b.id);
    expect(await ids(student)).toContain(mine.id);
    expect(await ids(student2)).not.toContain(mine.id);
    expect((await student2.patch(`/bookings/${mine.id}/cancel`)).status).toBe(404);
    expect((await student.patch(`/bookings/${mine.id}/cancel`)).body.status).toBe("cancelled");
    expect(await seatsLeft(event.id)).toBe(5);
  });
  test("cancelling twice at once releases the seats once", async () => {
    const event = await createEvent(5);
    const { body } = await student.post("/bookings", { resourceId: event.id, seats: 2 });
    const cancels = await Promise.all([1, 2, 3].map(() => student.patch(`/bookings/${body.id}/cancel`)));
    expect(cancels.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await seatsLeft(event.id)).toBe(5);
  });
  test("status only moves forward, only by staff; completed keeps the seats", async () => {
    const event = await createEvent(5);
    const { body } = await student.post("/bookings", { resourceId: event.id, seats: 2 });
    const move = (who, status) => who.patch(`/bookings/${body.id}/status`, { status });
    expect((await move(student, "confirmed")).status).toBe(403);
    expect((await move(staff, "completed")).status).toBe(409);
    expect((await move(staff, "confirmed")).status).toBe(200);
    expect((await move(staff, "completed")).status).toBe(200);
    expect((await move(staff, "confirmed")).status).toBe(409);
    expect((await move(staff, "pending")).status).toBe(422);
    expect(await seatsLeft(event.id)).toBe(3);
  });
  test("staff list all bookings and the bookings of one event", async () => {
    const event = await createEvent(5);
    await student.post("/bookings", { resourceId: event.id, seats: 1 });
    const nested = await staff.get(`/resources/${event.id}/bookings`);
    expect(nested.body.data).toHaveLength(1);
    expect(nested.body.data[0].student.username).toBe("student1");
    expect((await staff.get("/bookings")).status).toBe(200);
    expect((await student.get("/bookings")).status).toBe(403);
  });
});

test("the correlation ID is echoed, and a malformed one is replaced", async () => {
  const good = await request(app).get("/").set("x-correlation-id", "exam-1");
  expect(good.headers["x-correlation-id"]).toBe("exam-1");
  const bad = await request(app).get("/").set("x-correlation-id", "not valid!");
  expect(bad.headers["x-correlation-id"]).toMatch(/^[0-9a-f-]{36}$/);
});
