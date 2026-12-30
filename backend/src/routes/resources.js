const { Router } = require("express");
const { z } = require("zod");
const Event = require("../models/Event");
const Reservation = require("../models/Reservation");
const { requireRole } = require("../middleware/auth");
const { ApiError } = require("../errors");
const { parse, assertId } = require("../validate");
const { resourceView, bookingView } = require("../serializers");

const router = Router();

const eventFields = z.object({
  name: z.string("Name is required").trim().min(1, "Name is required").max(120),
  description: z.string().max(2000).default(""),
  location: z.string().max(120).default(""),
  startTime: z.coerce.date("startTime must be a date"),
  endTime: z.coerce.date("endTime must be a date"),
  totalSeats: z.int("totalSeats must be a whole number").min(1, "totalSeats must be at least 1"),
});

function assertTimes({ startTime, endTime }) {
  if (endTime <= startTime) throw new ApiError(422, "VALIDATION_ERROR", "endTime must be after startTime");
}

/** "3" -> 3, anything unusable -> fallback, always inside [1, max]. */
function toPositiveInt(value, fallback, max) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, max) : fallback;
}

router.get("/", async (req, res) => {
  const page = toPositiveInt(req.query.page, 1, 100_000);
  const limit = toPositiveInt(req.query.limit, 10, 100);
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";

  // Escaped, so the search text is matched literally and cannot inject a regex.
  const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = q ? { $or: [{ name: pattern }, { location: pattern }, { description: pattern }] } : {};

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ startTime: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
  ]);
  res.json({ data: events.map(resourceView), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.get("/:id", async (req, res) => {
  assertId(req.params.id, "Event");
  const event = await Event.findById(req.params.id).lean();
  if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found");
  res.json(resourceView(event));
});

router.get("/:id/bookings", requireRole("staff"), async (req, res) => {
  assertId(req.params.id, "Event");
  if (!(await Event.exists({ _id: req.params.id }))) throw new ApiError(404, "NOT_FOUND", "Event not found");
  const rows = await Reservation.find({ event: req.params.id }).sort({ createdAt: -1 }).populate(["event", "student"]);
  res.json({ data: rows.map(bookingView) });
});

router.post("/", requireRole("staff"), async (req, res) => {
  const body = parse(eventFields, req.body);
  assertTimes(body);
  const event = await Event.create({ ...body, availableSeats: body.totalSeats });
  res.status(201).json(resourceView(event));
});

router.put("/:id", requireRole("staff"), async (req, res) => {
  assertId(req.params.id, "Event");
  const body = parse(eventFields, req.body);
  assertTimes(body);

  // One atomic step: reserved = totalSeats - availableSeats is read and applied by the
  // database itself, so a reservation made at the same moment cannot be lost.
  const reserved = { $subtract: ["$totalSeats", "$availableSeats"] };
  const literals = Object.fromEntries(Object.entries(body).map(([key, value]) => [key, { $literal: value }]));
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, $expr: { $lte: [reserved, body.totalSeats] } },
    [{ $set: { ...literals, availableSeats: { $subtract: [body.totalSeats, reserved] }, updatedAt: "$$NOW" } }],
    { returnDocument: "after", updatePipeline: true },
  );
  if (event) return res.json(resourceView(event));

  if (!(await Event.exists({ _id: req.params.id }))) throw new ApiError(404, "NOT_FOUND", "Event not found");
  throw new ApiError(409, "CAPACITY_CONFLICT", "Total seats cannot be lower than the seats already reserved");
});

router.delete("/:id", requireRole("staff"), async (req, res) => {
  assertId(req.params.id, "Event");
  // Any booking blocks the delete, so a student's history never points at a missing event.
  if (await Reservation.exists({ event: req.params.id }))
    throw new ApiError(409, "EVENT_IN_USE", "This event has reservations and cannot be deleted");
  if (!(await Event.findByIdAndDelete(req.params.id))) throw new ApiError(404, "NOT_FOUND", "Event not found");
  res.status(204).end();
});

module.exports = router;
