const { Router } = require("express");
const { z } = require("zod");
const { ALLOWED_FROM, moveBooking, reserve } = require("../booking-rules");
const { requireRole } = require("../middleware/auth");
const { bookingList, bookingView } = require("../serializers");
const { getStore } = require("../store");
const { parse } = require("../validate");

const router = Router();

const newBooking = z.object({
  resourceId: z.string("Choose an event").min(1, "Choose an event"),
  seats: z.int("Seats must be a whole number").min(1, "Reserve at least 1 seat"),
});
const newStatus = z.object({
  status: z.enum(Object.keys(ALLOWED_FROM), "Status must be confirmed, completed or cancelled"),
});

router.post("/", requireRole("student"), async (req, res) => {
  const { resourceId, seats } = parse(newBooking, req.body);
  const booking = await getStore().update((data) =>
    bookingView(data, reserve(data, { eventId: resourceId, seats, student: req.user.username })),
  );
  req.log.info({ bookingId: booking.id, resourceId, seats }, "booking created");
  res.status(201).json(booking);
});

router.get("/mine", requireRole("student"), async (req, res) => {
  const data = await getStore().read();
  res.json(bookingList(data, data.bookings.filter((b) => b.student === req.user.username)));
});

router.get("/", requireRole("staff"), async (req, res) => {
  const data = await getStore().read();
  res.json(bookingList(data, data.bookings, { withStudent: true }));
});

router.patch("/:id/status", requireRole("staff"), async (req, res) => {
  const { status } = parse(newStatus, req.body);
  const booking = await getStore().update((data) =>
    bookingView(data, moveBooking(data, { id: req.params.id, status }), { withStudent: true }),
  );
  req.log.info({ bookingId: booking.id, status }, "booking status changed");
  res.json(booking);
});

// A student can only cancel, and only their own.
router.patch("/:id/cancel", requireRole("student"), async (req, res) => {
  const booking = await getStore().update((data) =>
    bookingView(data, moveBooking(data, { id: req.params.id, status: "cancelled", student: req.user.username })),
  );
  req.log.info({ bookingId: booking.id }, "booking cancelled by student");
  res.json(booking);
});

module.exports = router;
