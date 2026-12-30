const mongoose = require("mongoose");

// Booking (B) of variant 1.
const schema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    seats: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true },
);
schema.index({ student: 1, createdAt: -1 }); // GET /bookings/mine
schema.index({ event: 1, status: 1 }); // bookings of one event, delete check

module.exports = mongoose.model("Reservation", schema);
