const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const { uploadBuffer } = require("../config/cloudinary");
const haversineDistanceKm = require("../utils/haversine");

// POST /api/listings  (host only)
const createProperty = asyncHandler(async (req, res) => {
  const hostProfile = await HostProfile.findOne({ user: req.user._id });
  if (!hostProfile) {
    res.status(403);
    throw new Error("Only registered hosts can create listings");
  }

  const {
    title, description, address, longitude, latitude, rent, roomType,
    occupancy, genderPreference, amenities, messAvailable, semesterFrom, semesterTo,
  } = req.body;

  let images = [];
  if (req.files?.length) {
    images = await Promise.all(
      req.files.map((file) => uploadBuffer(file.buffer, "unistay/properties"))
    );
  }

  const property = await Property.create({
    host: hostProfile._id,
    title,
    description,
    address,
    location: { type: "Point", coordinates: [longitude, latitude] },
    rent,
    roomType,
    occupancy,
    genderPreference,
    amenities,
    messAvailable,
    images,
    semesterAvailability: { from: semesterFrom, to: semesterTo },
    status: "pending", // goes live only after admin moderation
  });

  res.status(201).json({ success: true, property });
});

// GET /api/listings/:id
const getProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id).populate({
    path: "host",
    select: "verificationStatus responseRate",
  });

  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  res.json({ success: true, property });
});

// GET /api/listings/nearby
// Query params validated by nearbyQuerySchema: longitude, latitude, maxDistanceKm, and optional filters.
const getNearbyProperties = asyncHandler(async (req, res) => {
  const {
    longitude, latitude, maxDistanceKm,
    minRent, maxRent, roomType, genderPreference, messAvailable,
  } = req.query;

  const filter = {
    status: "active",
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: [longitude, latitude] },
        $maxDistance: maxDistanceKm * 1000, // meters
      },
    },
  };

  if (minRent !== undefined || maxRent !== undefined) {
    filter.rent = {};
    if (minRent !== undefined) filter.rent.$gte = minRent;
    if (maxRent !== undefined) filter.rent.$lte = maxRent;
  }
  if (roomType) filter.roomType = roomType;
  if (genderPreference) filter.genderPreference = genderPreference;
  if (messAvailable !== undefined) filter.messAvailable = messAvailable;

  const properties = await Property.find(filter).limit(50).lean();

  // $near already sorts by distance, but we attach the human-readable km for the UI.
  const withDistance = properties.map((p) => ({
    ...p,
    distanceKm: Number(
      haversineDistanceKm([longitude, latitude], p.location.coordinates).toFixed(2)
    ),
  }));

  res.json({ success: true, count: withDistance.length, properties: withDistance });
});

module.exports = { createProperty, getProperty, getNearbyProperties };
