const mongoose = require("mongoose");

// Resource (A) of variant 1.
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    location: { type: String, default: "" },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    totalSeats: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);
schema.index({ startTime: 1, _id: 1 }); // catalogue sort order

module.exports = mongoose.model("Event", schema);
