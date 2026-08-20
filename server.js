const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Ride = require('./models/Ride');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const MONGODB_URI = 'mongodb://ppngodidi322_db_user:qSBEOqql6D8zQlDC@ac-ewxdmqg-shard-00-00.8xzkm3s.mongodb.net:27017,ac-ewxdmqg-shard-00-01.8xzkm3s.mongodb.net:27017,ac-ewxdmqg-shard-00-02.8xzkm3s.mongodb.net:27017/?ssl=true&replicaSet=atlas-nwpf6d-shard-0&authSource=admin&appName=RideCluster';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch(err => console.error('MongoDB connection error:', err));

app.post('/api/rides', async (req, res) => {
  try {
    console.log("Received ride request:", req.body);
    const { pickup, dropoff, pickupName, dropoffName } = req.body;
    const ride = new Ride({ pickup, dropoff, pickupName, dropoffName });
    const savedRide = await ride.save();
    res.status(201).json(savedRide);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/rides', async (req, res) => {
  try {
    const rides = await Ride.find().sort({ createdAt: -1 });
    res.json(rides);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});