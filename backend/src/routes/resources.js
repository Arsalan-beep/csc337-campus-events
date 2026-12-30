const { randomUUID } = require("node:crypto");
const { Router } = require("express");
const { z } = require("zod");
const { CATEGORIES, findEvent, reservedSeats } = require("../booking-rules");
const { ApiError } = require("../errors");
const { requireRole } = require("../middleware/auth");
const { bookingList, resourceView } = require("../serializers");
const { getStore } = require("../store");
const { parse } = require("../validate");

const router = Router();

const isoDate = (field) => z.coerce.date(`${field} must be a date`).transform((d) => d.toISOString());
const eventFields = z
  .object({
    name: z.string("Name is required").trim().min(1, "Name is required").max(120),
    category: z.enum(CATEGORIES, `category must be one of: ${CATEGORIES.join(", ")}`),
    description: z.string().max(2000).default(""),
    location: z.string().max(120).default(""),
    startTime: isoDate("startTime"),
    endTime: isoDate("endTime"),
    totalSeats: z.int("totalSeats must be a whole number").min(1, "totalSeats must be at least 1"),
  })
  .refine((e) => e.endTime > e.startTime, { path: ["endTime"], message: "endTime must be after startTime" });

/** "3" -> 3, anything unusable -> fallback, always inside [1, max]. */
function toPositiveInt(value, fallback, max) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : fallback;
}

// q, page and limit are the exam's contract. category, available and sort are optional extras.
router.get("/", async (req, res) => {
  const page = toPositiveInt(req.query.page, 1, 100_000);
  const limit = toPositiveInt(req.query.limit, 10, 100);
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";

  const { category, available, sort } = req.query;

  const data = await getStore().read();
  const byDate = (a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id);
  const matches = data.events
    .map((e) => resourceView(data, e))
    .filter((e) => [e.name, e.location, e.description].some((text) => text.toLowerCase().includes(q)))
    .filter((e) => !category || e.category === category)
    .filter((e) => available !== "true" || e.availableSeats > 0)
    .sort((a, b) => (sort === "seats" ? b.availableSeats - a.availableSeats : 0) || byDate(a, b));
  const total = matches.length;
  res.json({
    data: matches.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

router.get("/:id", async (req, res) => {
  const data = await getStore().read();
  res.json(resourceView(data, findEvent(data, req.params.id)));
});

router.get("/:id/bookings", requireRole("staff"), async (req, res) => {
  const data = await getStore().read();
  const event = findEvent(data, req.params.id);
  res.json(bookingList(data, data.bookings.filter((b) => b.eventId === event.id), { withStudent: true }));
});

router.post("/", requireRole("staff"), async (req, res) => {
  const event = { id: randomUUID(), ...parse(eventFields, req.body) };
  const view = await getStore().update((data) => {
    data.events.push(event);
    return resourceView(data, event);
  });
  res.status(201).json(view);
});

router.put("/:id", requireRole("staff"), async (req, res) => {
  const fields = parse(eventFields, req.body);
  const view = await getStore().update((data) => {
    const event = findEvent(data, req.params.id);
    if (fields.totalSeats < reservedSeats(data, event.id))
      throw new ApiError(409, "CAPACITY_CONFLICT", "Total seats cannot be lower than the seats already reserved");
    return resourceView(data, Object.assign(event, fields));
  });
  res.json(view);
});

router.delete("/:id", requireRole("staff"), async (req, res) => {
  await getStore().update((data) => {
    const event = findEvent(data, req.params.id);
    // Any booking blocks the delete, so a student's history never points at a missing event.
    if (data.bookings.some((b) => b.eventId === event.id))
      throw new ApiError(409, "EVENT_IN_USE", "This event has reservations and cannot be deleted");
    data.events = data.events.filter((e) => e !== event);
  });
  res.status(204).end();
});

module.exports = router;
