// Initialize the Leaflet map centered on London
const map = L.map("map").setView([51.505, -0.09], 13);
let routeLayers = [];
let activeRideLayers = [];

async function calculateRoutes(pickup, dropoff) {
  try {
    const response = await fetch(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      {
        method: "POST",
        headers: {
          Authorization:
            "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjY4ZDc5YmM1YWZkYTQxNGZhZmRlN2NlMWNjZjNmODBmIiwiaCI6Im11cm11cjY0In0=",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coordinates: [
            [pickup.lng, pickup.lat],
            [dropoff.lng, dropoff.lat],
          ],
        }),
      },
    );

    const data = await response.json();
    console.log(data);
    console.log("Status:", response.status);
    console.log("Response:", data);

    drawRoutes(data.features);

    return data.features;
  } catch (err) {
    console.error("Routing error:", err);
    return [];
  }
}

function drawRoutes(features) {
  routeLayers.forEach((layer) => map.removeLayer(layer));
  routeLayers = [];

  features.forEach((feature, index) => {
    const coordinates = feature.geometry.coordinates.map((coord) => [
      coord[1],
      coord[0],
    ]);

    const routeLine = L.polyline(coordinates, {
      color: index === 0 ? "#2563eb" : "#f59e0b",
      weight: 6,
      opacity: 0.8,
    }).addTo(map);

    const summary = feature.properties.summary;

    routeLine.bindPopup(`
      <b>${index === 0 ? "Fastest Route" : "Alternative Route"}</b><br>
      Distance: ${(summary.distance / 1000).toFixed(1)} km<br>
      Duration: ${Math.round(summary.duration / 60)} mins
    `);

    routeLayers.push(routeLine);
  });
}

// Add OpenStreetMap tiles as the base layer
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

// State variables for tracking markers
let pickupMarker = null;
let dropoffMarker = null;
let clickState = "pickup";

// Cache DOM element references
const instruction = document.getElementById("instruction");
const rideControls = document.getElementById("ride-controls");
const requestBtn = document.getElementById("request-btn");
const resetBtn = document.getElementById("reset-btn");
const ridesList = document.getElementById("rides-list");

// Define a green icon for pickup markers
const greenIcon = L.icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Define a red icon for dropoff markers
const redIcon = L.icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Handle map clicks to place pickup and dropoff markers
map.on("click", function (e) {
  if (clickState === "pickup") {
    if (pickupMarker) map.removeLayer(pickupMarker);
    pickupMarker = L.marker(e.latlng, { icon: greenIcon })
      .addTo(map)
      .bindPopup("Pickup")
      .openPopup();
    clickState = "dropoff";
    instruction.textContent = "Now click to set your dropoff location";
  } else if (clickState === "dropoff") {
    if (dropoffMarker) map.removeLayer(dropoffMarker);
    dropoffMarker = L.marker(e.latlng, { icon: redIcon })
      .addTo(map)
      .bindPopup("Dropoff")
      .openPopup();
    calculateRoutes(
      {
        lat: pickupMarker.getLatLng().lat,
        lng: pickupMarker.getLatLng().lng,
      },
      {
        lat: dropoffMarker.getLatLng().lat,
        lng: dropoffMarker.getLatLng().lng,
      },
    );
    clickState = "done";
    instruction.textContent = 'Ready! Click "Request Ride" to submit.';
    rideControls.classList.remove("hidden");
  }
});

async function getLocationName(lat, lng) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
    );

    const data = await response.json();

    return (
      data.name ||
      data.address?.attraction ||
      data.address?.suburb ||
      data.address?.neighbourhood ||
      data.address?.city ||
      "Unknown Location"
    );
  } catch (err) {
    console.error("Reverse geocoding error:", err);
    return "Unknown Location";
  }
}

function resetMarkers() {
  // Remove current booking markers
  if (pickupMarker) map.removeLayer(pickupMarker);
  if (dropoffMarker) map.removeLayer(dropoffMarker);

  pickupMarker = null;
  dropoffMarker = null;

  // Remove displayed routes
  routeLayers.forEach((layer) => {
    map.removeLayer(layer);
  });
  routeLayers = [];

  // Remove markers/routes from selected historical ride
  activeRideLayers.forEach((layer) => {
    map.removeLayer(layer);
  });
  activeRideLayers = [];

  // Reset UI state
  clickState = "pickup";

  instruction.textContent = "Click the map to set your pickup location";

  rideControls.classList.add("hidden");
}

resetBtn.addEventListener("click", resetMarkers);

function addRideToList(ride) {
  // Create a list item showing the ride's status and coordinates
  const li = document.createElement("li");
  li.innerHTML = `
    <span class="status ${ride.status}">${ride.status}</span>
    Pickup: ${ride.pickupName}<br>
    Dropoff: ${ride.dropoffName}
  `;
  li.addEventListener("click", () => {
    showRideRoute(ride);
  });

  ridesList.prepend(li);
}

function addRideToMap(ride) {
  // Draw a teal circle at the pickup location
  L.circleMarker([ride.pickup.lat, ride.pickup.lng], {
    radius: 8,
    color: "#00d4aa",
    fillColor: "#00d4aa",
    fillOpacity: 0.7,
  })
    .addTo(map)
    .bindPopup("Pickup (Ride " + ride._id.slice(-4) + ")");

  // Draw a red circle at the dropoff location
  L.circleMarker([ride.dropoff.lat, ride.dropoff.lng], {
    radius: 8,
    color: "#e74c3c",
    fillColor: "#e74c3c",
    fillOpacity: 0.7,
  })
    .addTo(map)
    .bindPopup("Dropoff (Ride " + ride._id.slice(-4) + ")");
}

async function showRideRoute(ride) {
  activeRideLayers.forEach((layer) => {
    map.removeLayer(layer);
  });

  activeRideLayers = [];

  await calculateRoutes(ride.pickup, ride.dropoff);

  const pickup = L.marker([ride.pickup.lat, ride.pickup.lng], {
    icon: greenIcon,
  }).addTo(map);

  const dropoff = L.marker([ride.dropoff.lat, ride.dropoff.lng], {
    icon: redIcon,
  }).addTo(map);

  activeRideLayers.push(pickup);
  activeRideLayers.push(dropoff);

  map.fitBounds([
    [ride.pickup.lat, ride.pickup.lng],
    [ride.dropoff.lat, ride.dropoff.lng],
  ]);
}

requestBtn.addEventListener("click", async function () {
  if (!pickupMarker || !dropoffMarker) return;
  const pickupName = await getLocationName(
    pickupMarker.getLatLng().lat,
    pickupMarker.getLatLng().lng,
  );

  const dropoffName = await getLocationName(
    dropoffMarker.getLatLng().lat,
    dropoffMarker.getLatLng().lng,
  );
  console.log("Pickup Name:", pickupName);
  console.log("Dropoff Name:", dropoffName);
  // Build the ride data from marker positions
  const rideData = {
    pickup: {
      lat: pickupMarker.getLatLng().lat,
      lng: pickupMarker.getLatLng().lng,
    },
    dropoff: {
      lat: dropoffMarker.getLatLng().lat,
      lng: dropoffMarker.getLatLng().lng,
    },
    pickupName: pickupName,
    dropoffName: dropoffName,
  };

  // Send the ride to the server
  try {
    console.log("Sending ride data to server:", rideData);
    const response = await fetch("/api/rides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rideData),
    });
    const savedRide = await response.json();
    addRideToList(savedRide);
    addRideToMap(savedRide);
    resetMarkers();
  } catch (err) {
    console.error("Error requesting ride:", err);
  }
});

// Fetch all rides from the database and display them
async function loadRides() {
  try {
    const response = await fetch("/api/rides");
    const rides = await response.json();
    rides.forEach((ride) => {
      addRideToList(ride);
    });
  } catch (err) {
    console.error("Error loading rides:", err);
  }
}

// Load rides as soon as the page opens
loadRides();
