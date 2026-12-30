/** @jest-environment node */
import { PATCH } from "@/app/api/staff/bookings/[id]/status/route";
import { DELETE as deleteEvent } from "@/app/api/staff/events/[id]/route";
import { POST as createEvent } from "@/app/api/staff/events/route";
import { GET as health } from "@/app/api/health/route";
import { getToken } from "next-auth/jwt";

jest.mock("next-auth/jwt", () => ({ getToken: jest.fn() }));
jest.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ getAll: () => [] }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const loginAs = (role: "student" | "staff" | null) =>
  jest
    .mocked(getToken)
    .mockResolvedValue(
      (role && { role, username: "x", accessToken: "t", accessTokenExpires: Date.now() + 60_000 }) as never,
    );
const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("PATCH /api/staff/bookings/:id/status checks the role itself, without the middleware", () => {
  const call = () =>
    PATCH(new Request("http://web.test/api/staff/bookings/b1/status", { method: "PATCH", body: '{"status":"confirmed"}' }), {
      params: Promise.resolve({ id: "b1" }),
    });

  it("401 for a guest and 403 for a student, and the API is never called", async () => {
    loginAs(null);
    expect((await call()).status).toBe(401);
    loginAs("student");
    expect((await call()).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("200 for staff", async () => {
    loginAs("staff");
    fetchMock.mockResolvedValue(Response.json({ id: "b1", resourceId: "e1", status: "confirmed" }));
    expect((await call()).status).toBe(200);
  });
});

describe("staff event handlers check the role themselves too", () => {
  const create = () =>
    createEvent(new Request("http://web.test/api/staff/events", { method: "POST", body: "{}" }), {
      params: Promise.resolve({}),
    });
  const remove = () =>
    deleteEvent(new Request("http://web.test/api/staff/events/e1", { method: "DELETE" }), {
      params: Promise.resolve({ id: "e1" }),
    });

  it("401 for a guest and 403 for a student", async () => {
    loginAs(null);
    expect([(await create()).status, (await remove()).status]).toEqual([401, 401]);
    loginAs("student");
    expect([(await create()).status, (await remove()).status]).toEqual([403, 403]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("201 and 204 for staff", async () => {
    loginAs("staff");
    fetchMock.mockResolvedValueOnce(Response.json({ id: "e1" }, { status: 201 }));
    expect((await create()).status).toBe(201);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect((await remove()).status).toBe(204);
  });
});

describe("GET /api/health", () => {
  const call = () => health(new Request("http://web.test/api/health"), { params: Promise.resolve({}) });

  it("200 when the API answers", async () => {
    fetchMock.mockResolvedValue(Response.json({ data: [] }));
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "healthy",
      uptime: expect.any(Number),
      timestamp: expect.any(String),
      dependencies: { api: "up" },
    });
  });

  it("503 when the API cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const res = await call();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: "unhealthy", dependencies: { api: "down" } });
  });
});
