// The public JSON shapes.
const { availableSeats, findEvent } = require("./booking-rules");
const { findUser } = require("./users");

const resourceView = (data, event) => ({ ...event, availableSeats: availableSeats(data, event) });

function bookingView(data, booking, { withStudent = false } = {}) {
  const { name, location, startTime, endTime } = findEvent(data, booking.eventId);
  return {
    id: booking.id,
    resourceId: booking.eventId,
    resource: { name, location, startTime, endTime },
    seats: booking.seats,
    status: booking.status,
    createdAt: booking.createdAt,
    ...(withStudent && { student: { username: booking.student, name: findUser(booking.student)?.name } }),
  };
}

/** Newest first. */
const bookingList = (data, bookings, options) => ({
  data: bookings.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)).map((b) => bookingView(data, b, options)),
});

module.exports = { bookingList, bookingView, resourceView };
