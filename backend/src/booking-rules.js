// The booking rules. Plain functions on the document { events, bookings }: no HTTP, no storage.
const { randomUUID } = require("node:crypto");
const { ApiError } = require("./errors");

const CATEGORIES = ["talk", "workshop", "competition", "career", "community"];

// new status -> statuses it may come from. Nothing leads back to an earlier status.
const ALLOWED_FROM = {
  confirmed: ["pending"],
  completed: ["confirmed"],
  cancelled: ["pending", "confirmed"],
};

const findEvent = (data, id) => {
  const event = data.events.find((e) => e.id === id);
  if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found");
  return event;
};

/** Calculated from the bookings, never stored, so it cannot be wrong. Only a cancellation frees seats. */
const reservedSeats = (data, eventId) =>
  data.bookings
    .filter((b) => b.eventId === eventId && b.status !== "cancelled")
    .reduce((sum, b) => sum + b.seats, 0);

const availableSeats = (data, event) => event.totalSeats - reservedSeats(data, event.id);

function reserve(data, { eventId, seats, student }) {
  const event = findEvent(data, eventId);
  if (new Date(event.startTime) <= new Date())
    throw new ApiError(422, "EVENT_STARTED", "This event has already started, so it cannot be reserved");

  const left = availableSeats(data, event);
  if (seats > left) {
    const message =
      left === 0
        ? `No seats left for "${event.name}"`
        : `Not enough seats left for "${event.name}": you asked for ${seats}, only ${left} available`;
    throw new ApiError(409, "NO_SEATS_LEFT", message, { availableSeats: left });
  }

  const booking = {
    id: randomUUID(),
    eventId,
    student,
    seats,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  data.bookings.push(booking);
  return booking;
}

/** Moves a booking forward. With `student`, somebody else's booking counts as not found. */
function moveBooking(data, { id, status, student }) {
  const booking = data.bookings.find((b) => b.id === id && (!student || b.student === student));
  if (!booking) throw new ApiError(404, "NOT_FOUND", "Reservation not found");
  if (!ALLOWED_FROM[status].includes(booking.status))
    throw new ApiError(409, "INVALID_STATUS_CHANGE", `A ${booking.status} reservation cannot become ${status}`);
  booking.status = status;
  return booking;
}

module.exports = { ALLOWED_FROM, CATEGORIES, availableSeats, findEvent, moveBooking, reserve, reservedSeats };
