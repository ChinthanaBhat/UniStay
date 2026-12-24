const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const Review = require("../models/Review");
const Report = require("../models/Report");
const Inquiry = require("../models/Inquiry");
const User = require("../models/User");
const { cloudinary, uploadBuffer } = require("../config/cloudinary");
const haversineDistanceKm = require("../utils/haversine");
const { computeTrustScore, computeMatchScore } = require("../utils/scoring");

const MAX_IMAGES = 8;

function normalizeAmenities(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Map();
  for (const item of list) {
    const clean = String(item || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) seen.set(key, clean);
  }
  return Array.from(seen.values());
}

// Accepts an array or a JSON string; returns clean, de-duplicated options sorted by sharing.
function prepareSharingOptions(raw) {
  let list = raw;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = null;
    }
  }
  if (!Array.isArray(list)) return [];
  const seen = new Map();
  for (const o of list) {
    const sharing = Number(o?.sharing);
    const rent = Number(o?.rent);
    if (
      Number.isInteger(sharing) && sharing >= 1 && sharing <= 10 &&
      Number.isFinite(rent) && rent > 0 && !seen.has(sharing)
    ) {
      seen.set(sharing, { sharing, rent });
    }
  }
  return [...seen.values()].sort((a, b) => a.sharing - b.sharing);
}

function parseYearMonth(str) {
  const m = String(str || "").match(/^(\d{4})-(\d{1,2})/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

function matchesSemester(listing, semester) {
  if (!semester) return true;
  const fromIdx = parseYearMonth(listing.semesterAvailability?.from);
  const toIdx = parseYearMonth(listing.semesterAvailability?.to);
  if (fromIdx === null && toIdx === null) return false;

  const start = fromIdx !== null ? fromIdx : toIdx;
  const end = toIdx !== null ? toIdx : fromIdx;
  const lo = Math.min(start, end);
  const hi = Math.min(Math.max(start, end), lo + 24);

  for (let idx = lo; idx <= hi; idx++) {
    const month = (idx % 12) + 1;
    if (semester === "jan-jun" && month >= 1 && month <= 6) return true;
    if (semester === "jul-dec" && month >= 7 && month <= 12) return true;
  }
  return false;
}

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
    title, description, address, longitude, latitude, sharingOptions, roomType,
    occupancy, genderPreference, amenities, messAvailable, semesterFrom, semesterTo,
    deposit, messCharge,
  } = req.body;

  const options = prepareSharingOptions(sharingOptions);
  if (!options.length) {
    res.status(400);
    throw new Error("Add at least one sharing option with a rent");
  }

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
    rent: Math.min(...options.map((o) => o.rent)),
    sharingOptions: options,
    roomType,
    occupancy,
    genderPreference,
    amenities: normalizeAmenities(amenities),
    messAvailable,
    deposit,
    messCharge,
    images,
    semesterAvailability: { from: semesterFrom, to: semesterTo },
    status: "pending", // goes live only after admin moderation
  });

  res.status(201).json({ success: true, property });
});

// GET /api/listings  (authenticated student/admin, active listings only, paginated)
const browseProperties = asyncHandler(async (req, res) => {
  const {
    page, limit, q, minRent, maxRent, roomType, genderPreference, messAvailable, semester, sort,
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

  const allMatching = await Property.find(filter)
    .sort(sortMap[sort])
    .populate({ path: "host", select: "verificationStatus" })
    .lean();

  const filtered = semester
    ? allMatching.filter((p) => matchesSemester(p, semester))
    : allMatching;
  const total = filtered.length;
  const properties = filtered.slice((page - 1) * limit, page * limit);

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

// GET /api/listings/:id  (active for all authenticated users; pending/rejected also visible to admin or owner host)
const getProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id)
    .populate({
      path: "host",
      select: "verificationStatus responseRate user contactPhone",
      populate: { path: "user", select: "name" },
    })
    .lean();

  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  const isAdmin = req.user?.role === "admin";
  const hostUserId = property.host?.user?._id || property.host?.user;
  const isOwner =
    Boolean(req.user?._id) && hostUserId && String(hostUserId) === String(req.user._id);
  if (property.status !== "active" && !isAdmin && !isOwner) {
    res.status(404);
    throw new Error("Listing not found");
  }

  // Count a page view unless the owner or an admin is looking (fire and forget).
  if (property.status === "active" && !isAdmin && !isOwner) {
    Property.updateOne({ _id: property._id }, { $inc: { views: 1 } }).catch(() => null);
  }

  const [reviewStats, openReports] = await Promise.all([
    Review.aggregate([
      { $match: { property: property._id } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Report.countDocuments({ property: property._id, status: "open" }),
  ]);

  const avgRating = reviewStats[0]?.avg || 0;
  const reviewCount = reviewStats[0]?.count || 0;

  const trust = computeTrustScore({
    hostVerified: property.host?.verificationStatus === "verified",
    averageRating: avgRating,
    reviewCount,
    property,
    hostResponseRate: property.host?.responseRate || 0,
    openReports,
  });

  const campusLat = parseFloat(req.query.lat);
  const campusLng = parseFloat(req.query.lng);
  const campusCoords =
    Number.isFinite(campusLat) && Number.isFinite(campusLng) &&
    Math.abs(campusLat) <= 90 && Math.abs(campusLng) <= 180
      ? [campusLng, campusLat]
      : null;

  const match =
    req.user?.role === "student"
      ? computeMatchScore({ property, preferences: req.user.preferences || {}, campusCoords })
      : null;

  if (property.host) {
    // Name is public; the phone number is only returned to signed-in users so it cannot be scraped.
    property.listedBy = {
      name: property.host.user?.name || "Host",
      phone: req.user ? property.host.contactPhone || null : null,
    };
    delete property.host.user;
    delete property.host.contactPhone;
  }

  res.json({
    success: true,
    property: {
      ...property,
      trustScore: trust.score,
      trustBreakdown: trust.breakdown,
      ...(match ? { matchScore: match.score, matchBreakdown: match.breakdown } : {}),
    },
  });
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
    title, description, address, longitude, latitude, sharingOptions, roomType,
    occupancy, genderPreference, amenities, messAvailable, semesterFrom, semesterTo, removeImageIds,
    deposit, messCharge,
  } = req.body;

  const simple = {
    title, description, address, roomType, occupancy,
    genderPreference, amenities, messAvailable, deposit, messCharge,
  };
  Object.entries(simple).forEach(([key, value]) => {
    if (value !== undefined) {
      property[key] = key === "amenities" ? normalizeAmenities(value) : value;
    }
  });

  if (sharingOptions !== undefined) {
    const options = prepareSharingOptions(sharingOptions);
    if (!options.length) {
      res.status(400);
      throw new Error("Add at least one sharing option with a rent");
    }
    property.sharingOptions = options;
    property.rent = Math.min(...options.map((o) => o.rent));
  }

  if (longitude !== undefined && latitude !== undefined) {
    property.location = { type: "Point", coordinates: [longitude, latitude] };
  }
  if (semesterFrom !== undefined) property.semesterAvailability.from = semesterFrom;
  if (semesterTo !== undefined) property.semesterAvailability.to = semesterTo;

  const idsToRemove = Array.isArray(removeImageIds)
    ? removeImageIds
    : removeImageIds
      ? [removeImageIds]
      : [];
  if (idsToRemove.length > 0) {
    const removeSet = new Set(idsToRemove);
    const toDelete = property.images.filter((img) => removeSet.has(img.publicId));
    if (toDelete.length > 0) {
      await deleteImages(toDelete);
      property.images = property.images.filter((img) => !removeSet.has(img.publicId));
    }
  }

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
  property.rejectionReason = "";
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
  await Promise.all([
    Review.deleteMany({ property: property._id }),
    Inquiry.deleteMany({ property: property._id }),
    Report.deleteMany({ property: property._id }),
    User.updateMany({ wishlist: property._id }, { $pull: { wishlist: property._id } }),
  ]);
  await property.deleteOne();

  res.json({ success: true, message: "Listing deleted" });
});

// GET /api/listings/nearby
const getNearbyProperties = asyncHandler(async (req, res) => {
  const {
    longitude, latitude, maxDistanceKm, q,
    minRent, maxRent, roomType, genderPreference, messAvailable, semester, sort,
    page, limit,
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

  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

  const rawProperties = await Property.find(filter)
    .limit(200)
    .populate({ path: "host", select: "verificationStatus responseRate" })
    .lean();

  const semesterFiltered = semester
    ? rawProperties.filter((p) => matchesSemester(p, semester))
    : rawProperties;

  if (sort === "rent_asc") semesterFiltered.sort((a, b) => a.rent - b.rent);
  else if (sort === "rent_desc") semesterFiltered.sort((a, b) => b.rent - a.rent);
  else if (sort === "newest") {
    semesterFiltered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const total = semesterFiltered.length;
  const start = (page - 1) * limit;
  const limited = semesterFiltered.slice(start, start + limit);
  const ids = limited.map((p) => p._id);

  const [reviewAgg, reportAgg] = await Promise.all([
    Review.aggregate([
      { $match: { property: { $in: ids } } },
      { $group: { _id: "$property", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Report.aggregate([
      { $match: { property: { $in: ids }, status: "open" } },
      { $group: { _id: "$property", count: { $sum: 1 } } },
    ]),
  ]);

  const reviewMap = new Map(reviewAgg.map((r) => [String(r._id), r]));
  const reportMap = new Map(reportAgg.map((r) => [String(r._id), r.count]));
  const prefs = req.user?.preferences || {};

  const enriched = limited.map((p) => {
    const distanceKm = Number(
      haversineDistanceKm([longitude, latitude], p.location.coordinates).toFixed(2)
    );
    const rStats = reviewMap.get(String(p._id));
    const openReports = reportMap.get(String(p._id)) || 0;

    const trust = computeTrustScore({
      hostVerified: p.host?.verificationStatus === "verified",
      averageRating: rStats?.avg || 0,
      reviewCount: rStats?.count || 0,
      property: p,
      hostResponseRate: p.host?.responseRate || 0,
      openReports,
    });

    const match =
      req.user?.role === "student"
        ? computeMatchScore({
            property: { ...p, distanceKm },
            preferences: prefs,
            campusCoords: [longitude, latitude],
          })
        : null;

    return {
      ...p,
      distanceKm,
      trustScore: trust.score,
      ...(match ? { matchScore: match.score } : {}),
    };
  });

  if (sort === "rent_asc") enriched.sort((a, b) => a.rent - b.rent);
  else if (sort === "rent_desc") enriched.sort((a, b) => b.rent - a.rent);
  else if (sort === "newest") enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    total,
    count: enriched.length,
    page,
    hasMore: total > start + limited.length,
    properties: enriched,
  });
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