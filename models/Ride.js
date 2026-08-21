const mongoose = require("mongoose");

const rideSchema = new mongoose.Schema({
  pickup: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  dropoff: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  pickupName: {
    type: String,
  },

  dropoffName: {
    type: String,
  },
  distanceKm: {
    type: Number,
  },
  durationMin: {
    type: Number,
  },
  estimatedFare: {
    type: Number,
  },
  route: {
    distance: Number,
    duration: Number,
    geometry: Array,
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "completed"],
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Ride", rideSchema);
