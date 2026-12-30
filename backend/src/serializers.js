// The public JSON shapes. Mongo internals (_id, __v, passwordHash) never leave the API.
const resourceView = (e) => ({
  id: String(e._id),
  name: e.name,
  description: e.description,
  location: e.location,
  startTime: e.startTime,
  endTime: e.endTime,
  totalSeats: e.totalSeats,
  availableSeats: e.availableSeats,
});

/** Needs `event` populated. `student` is included only when it is populated (staff views). */
const bookingView = (b) => ({
  id: String(b._id),
  resourceId: String(b.event._id),
  resource: {
    name: b.event.name,
    location: b.event.location,
    startTime: b.event.startTime,
    endTime: b.event.endTime,
  },
  seats: b.seats,
  status: b.status,
  createdAt: b.createdAt,
  ...(b.student?.username && { student: { username: b.student.username, name: b.student.name } }),
});

module.exports = { resourceView, bookingView };
