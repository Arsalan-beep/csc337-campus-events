// The public JSON shapes.
const { availableSeats, findEvent } = require("./booking-rules");
const { findUser } = require("./users");

const resourceView = (data, event) => ({
  category: "community", // for events saved before categories existed
  ...event,
  availableSeats: availableSeats(data, event),
});

function bookingView(data, booking, { withStudent = false } = {}) {
  const { name, category, location, startTime, endTime } = resourceView(data, findEvent(data, booking.eventId));
  return {
    id: booking.id,
    resourceId: booking.eventId,
    resource: { name, category, location, startTime, endTime },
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
