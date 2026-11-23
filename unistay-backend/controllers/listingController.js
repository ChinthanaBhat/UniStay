const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const { cloudinary, uploadBuffer } = require("../config/cloudinary");
const haversineDistanceKm = require("../utils/haversine");

const MAX_IMAGES = 8;

async function getHostProfileOr403(req, res) {
  const hostProfile = await HostProfile.findOne({ user: req.user._id });
  if (!hostProfile) {
    res.status(403);
    throw new Error("Only registered hosts can manage listings");
  }
  return hostProfile;
}

async function deleteImages(images) {
  await Promise.all(
    (images || []).map((img) =>
      cloudinary.uploader.destroy(img.publicId).catch(() => null)
    )
  );
}

// POST /api/listings  (host only)
const createProperty = asyncHandler(async (req, res) => {
  const hostProfile = await getHostProfileOr403(req, res);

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

// GET /api/listings  (public, active listings only, paginated)
const browseProperties = asyncHandler(async (req, res) => {
  const {
    page, limit, q, minRent, maxRent, roomType, genderPreference, messAvailable, sort,
  } = req.query;

  const filter = { status: "active" };

  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // escape regex characters
    filter.$or = [
      { title: { $regex: safe, $options: "i" } },
      { address: { $regex: safe, $options: "i" } },
    ];
  }
  if (minRent !== undefined || maxRent !== undefined) {
    filter.rent = {};
    if (minRent !== undefined) filter.rent.$gte = minRent;
    if (maxRent !== undefined) filter.rent.$lte = maxRent;
  }
  if (roomType) filter.roomType = roomType;
  if (genderPreference) filter.genderPreference = genderPreference;
  if (messAvailable !== undefined) filter.messAvailable = messAvailable;

  const sortMap = {
    newest: { createdAt: -1 },
    rent_asc: { rent: 1 },
    rent_desc: { rent: -1 },
  };

  const [total, properties] = await Promise.all([
    Property.countDocuments(filter),
    Property.find(filter)
      .sort(sortMap[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.json({
    success: true,
    total,
    page,
    pages: Math.ceil(total / limit),
    properties,
  });
});

// GET /api/listings/mine  (host only, all statuses)
const getMyProperties = asyncHandler(async (req, res) => {
  const hostProfile = await getHostProfileOr403(req, res);
  const properties = await Property.find({ host: hostProfile._id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, count: properties.length, properties });
});

// GET /api/listings/:id  (public: active listings only)
const getProperty = asyncHandler(async (req, res) => {
  const property = await Property.findOne({ _id: req.params.id, status: "active" }).populate({
    path: "host",
    select: "verificationStatus responseRate",
  });

  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  res.json({ success: true, property });
});

// PUT /api/listings/:id  (owner host only; goes back to "pending" for re-moderation)
const updateProperty = asyncHandler(async (req, res) => {
  const hostProfile = await getHostProfileOr403(req, res);
  const property = await Property.findOne({ _id: req.params.id, host: hostProfile._id });

  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  const {
    title, description, address, longitude, latitude, rent, roomType,
    occupancy, genderPreference, amenities, messAvailable, semesterFrom, semesterTo,
  } = req.body;

  const simple = {
    title, description, address, rent, roomType, occupancy,
    genderPreference, amenities, messAvailable,
  };
  Object.entries(simple).forEach(([key, value]) => {
    if (value !== undefined) property[key] = value;
  });

  if (longitude !== undefined && latitude !== undefined) {
    property.location = { type: "Point", coordinates: [longitude, latitude] };
  }
  if (semesterFrom !== undefined) property.semesterAvailability.from = semesterFrom;
  if (semesterTo !== undefined) property.semesterAvailability.to = semesterTo;

  if (req.files?.length) {
    if (property.images.length + req.files.length > MAX_IMAGES) {
      res.status(400);
      throw new Error(`A listing can have at most ${MAX_IMAGES} images`);
    }
    const uploaded = await Promise.all(
      req.files.map((file) => uploadBuffer(file.buffer, "unistay/properties"))
    );
    property.images.push(...uploaded);
  }

  property.status = "pending";
  await property.save();

  res.json({ success: true, property });
});

// DELETE /api/listings/:id  (owner host only)
const deleteProperty = asyncHandler(async (req, res) => {
  const hostProfile = await getHostProfileOr403(req, res);
  const property = await Property.findOne({ _id: req.params.id, host: hostProfile._id });

  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  await deleteImages(property.images);
  await property.deleteOne();

  res.json({ success: true, message: "Listing deleted" });
});

// GET /api/listings/nearby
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

  const withDistance = properties.map((p) => ({
    ...p,
    distanceKm: Number(
      haversineDistanceKm([longitude, latitude], p.location.coordinates).toFixed(2)
    ),
  }));

  res.json({ success: true, count: withDistance.length, properties: withDistance });
});

module.exports = {
  createProperty,
  browseProperties,
  getMyProperties,
  getProperty,
  updateProperty,
  deleteProperty,
  getNearbyProperties,
};