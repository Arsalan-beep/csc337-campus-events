const { Router } = require("express");
const { z } = require("zod");
const Event = require("../models/Event");
const Reservation = require("../models/Reservation");
const { requireRole } = require("../middleware/auth");
const { ApiError } = require("../errors");
const { parse, assertId } = require("../validate");
const { bookingView } = require("../serializers");

const router = Router();

// new status -> statuses it may come from. Nothing leads back to an earlier status.
const ALLOWED_FROM = {
  confirmed: ["pending"],
  completed: ["confirmed"],
  cancelled: ["pending", "confirmed"],
};

const newBooking = z.object({
  resourceId: z.string("Choose an event").min(1, "Choose an event"),
  seats: z.int("Seats must be a whole number").min(1, "Reserve at least 1 seat"),
});
const newStatus = z.object({
  status: z.enum(Object.keys(ALLOWED_FROM), "Status must be confirmed, completed or cancelled"),
});

const releaseSeats = (eventId, seats) => Event.updateOne({ _id: eventId }, { $inc: { availableSeats: seats } });

/**
 * Moves a booking forward. The current status is part of the filter, so if two requests
 * arrive together only one matches and the seats are given back exactly once.
 */
async function moveBooking(filter, status) {
  const booking = await Reservation.findOneAndUpdate(
    { ...filter, status: { $in: ALLOWED_FROM[status] } },
    { status },
    { returnDocument: "after" },
  );
  if (!booking) {
    const current = await Reservation.findOne(filter);
    if (!current) throw new ApiError(404, "NOT_FOUND", "Reservation not found");
    throw new ApiError(409, "INVALID_STATUS_CHANGE", `A ${current.status} reservation cannot become ${status}`);
  }
  if (status === "cancelled") await releaseSeats(booking.event, booking.seats);
  return booking.populate(["event", "student"]);
}

router.post("/", requireRole("student"), async (req, res) => {
  const { resourceId, seats } = parse(newBooking, req.body);
  assertId(resourceId, "Event");

  // Check and decrement in ONE database operation. Two students asking for the last
  // seat cannot both pass, which was possible with the midterm's read-then-save.
  const event = await Event.findOneAndUpdate(
    { _id: resourceId, availableSeats: { $gte: seats }, startTime: { $gt: new Date() } },
    { $inc: { availableSeats: -seats } },
    { returnDocument: "after" },
  );
  if (!event) {
    const current = await Event.findById(resourceId);
    if (!current) throw new ApiError(404, "NOT_FOUND", "Event not found");
    if (current.startTime <= new Date())
      throw new ApiError(422, "EVENT_STARTED", "This event has already started, so it cannot be reserved");
    const left = current.availableSeats;
    throw new ApiError(
      409,
      "NO_SEATS_LEFT",
      left === 0
        ? `No seats left for "${current.name}"`
        : `Not enough seats left for "${current.name}": you asked for ${seats}, only ${left} available`,
      { availableSeats: left },
    );
  }

  let booking;
  try {
    booking = await Reservation.create({ event: event._id, student: req.user._id, seats });
  } catch (err) {
    await releaseSeats(event._id, seats); // undo, or the seats would stay blocked
    throw err;
  }
  req.log.info({ bookingId: booking.id, resourceId, seats }, "booking created");
  res.status(201).json(bookingView(await booking.populate("event")));
});

router.get("/mine", requireRole("student"), async (req, res) => {
  const rows = await Reservation.find({ student: req.user._id }).sort({ createdAt: -1 }).populate("event");
  res.json({ data: rows.map(bookingView) });
});

router.get("/", requireRole("staff"), async (req, res) => {
  const rows = await Reservation.find().sort({ createdAt: -1 }).limit(200).populate(["event", "student"]);
  res.json({ data: rows.map(bookingView) });
});

router.patch("/:id/status", requireRole("staff"), async (req, res) => {
  assertId(req.params.id, "Reservation");
  const { status } = parse(newStatus, req.body);
  const booking = await moveBooking({ _id: req.params.id }, status);
  req.log.info({ bookingId: booking.id, status }, "booking status changed");
  res.json(bookingView(booking));
});

// A student can only cancel, and only their own: the owner is part of the filter.
router.patch("/:id/cancel", requireRole("student"), async (req, res) => {
  assertId(req.params.id, "Reservation");
  const booking = await moveBooking({ _id: req.params.id, student: req.user._id }, "cancelled");
  req.log.info({ bookingId: booking.id }, "booking cancelled by student");
  res.json(bookingView(booking));
});

module.exports = router;
