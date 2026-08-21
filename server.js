const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const Ride = require("./models/Ride");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const MONGODB_URI =
  "mongodb://ppngodidi322_db_user:qSBEOqql6D8zQlDC@ac-ewxdmqg-shard-00-00.8xzkm3s.mongodb.net:27017,ac-ewxdmqg-shard-00-01.8xzkm3s.mongodb.net:27017,ac-ewxdmqg-shard-00-02.8xzkm3s.mongodb.net:27017/?ssl=true&replicaSet=atlas-nwpf6d-shard-0&authSource=admin&appName=RideCluster";

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((err) => console.error("MongoDB connection error:", err));

app.get("/api/places", async (req, res) => {
  try {
    const query = req.query.q;

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&components=country:za&key=${process.env.GOOGLE_API_KEY}`,
    );

    const data = await response.json();

    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

app.get("/api/place-details", async (req, res) => {
  try {
    const placeId = req.query.placeId;

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,geometry&key=${process.env.GOOGLE_API_KEY}`,
    );

    const data = await response.json();

    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

app.get("/api/search-places", async (req, res) => {
  try {
    const query = req.query.q;
    const lat = req.query.lat || -33.9608;
    const lng = req.query.lng || 25.6022;

    const response = await fetch(
      `https://serpapi.com/search.json?engine=google_maps_autocomplete&q=${encodeURIComponent(query)}&ll=@${lat},${lng},14z&api_key=${process.env.SERPAPI_KEY}`,
    );

    const data = await response.json();

    res.json(data);
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

app.post("/api/rides", async (req, res) => {
  try {
    console.log("Received ride request:", req.body);
    const {
      pickup,
      dropoff,
      pickupName,
      dropoffName,
      distanceKm,
      durationMin,
      estimatedFare,
    } = req.body;
    const ride = new Ride({
      pickup,
      dropoff,
      pickupName,
      dropoffName,
      distanceKm,
      durationMin,
      estimatedFare,
    });
    const savedRide = await ride.save();
    res.status(201).json(savedRide);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/rides", async (req, res) => {
  try {
    const rides = await Ride.find().sort({ createdAt: -1 });
    res.json(rides);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
