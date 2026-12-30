const { test } = require("node:test");
const { expect } = require("expect");
const { availableSeats, findEvent, reserve } = require("../src/booking-rules");
const { createStore, memoryDriver } = require("../src/store");

const EVENT = "final-year-project-clinic"; // 2 seats

test("two servers sharing one store: 20 students, 2 seats, exactly 2 bookings", async () => {
  // Two stores on one driver behave like two Vercel instances: they do not see each other's
  // queue, so only the version check protects the seats.
  const driver = memoryDriver();
  const slow = { ...driver, load: () => new Promise((r) => setTimeout(r, Math.random() * 10)).then(driver.load) };
  const servers = [createStore(slow), createStore(slow)];

  const results = await Promise.allSettled(
    Array.from({ length: 20 }, (_, i) =>
      servers[i % 2].update((data) => reserve(data, { eventId: EVENT, seats: 1, student: `s${i}` })),
    ),
  );

  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  expect(results.filter((r) => r.status === "rejected").map((r) => r.reason.code)).toEqual(
    Array(18).fill("NO_SEATS_LEFT"),
  );
  const data = await servers[0].read();
  expect(data.bookings).toHaveLength(2);
  expect(availableSeats(data, findEvent(data, EVENT))).toBe(0);
});

test("a refused change saves nothing", async () => {
  const store = createStore(memoryDriver());
  await expect(
    store.update((data) => {
      data.events = [];
      throw new Error("refused");
    }),
  ).rejects.toThrow("refused");
  expect((await store.read()).events).toHaveLength(14);
});
