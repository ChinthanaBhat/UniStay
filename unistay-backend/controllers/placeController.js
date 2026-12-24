const asyncHandler = require("express-async-handler");
const Campus = require("../models/Campus");
const { normalize, scoreCampus } = require("../utils/fuzzy");
const { geocodeIndia } = require("../utils/geocode");
const { getOsmNearby } = require("../utils/osmNearby");

function toPlace(c) {
  return {
    name: `${c.name}, ${c.area}`,
    latitude: c.latitude,
    longitude: c.longitude,
    source: "campus",
  };
}

// GET /api/places/search?q=...
// 1) an area name lists every college in that area
// 2) a college name or short name (typos allowed) from our own list
// 3) otherwise OpenStreetMap across India
const searchPlaces = asyncHandler(async (req, res) => {
  const q = req.query.q;
  const campuses = await Campus.find().lean();
  const nq = normalize(q);

  // 1) The text is an area name: list every college in that area.
  const areaMatches = campuses.filter((c) => normalize(c.area) === nq).map(toPlace);
  if (areaMatches.length > 0) {
    return res.json({ success: true, places: areaMatches });
  }

  // 2) The text matches a college name or short name (typos allowed).
  const nameMatches = campuses
    .map((c) => ({ c, score: scoreCampus(q, c) }))
    .filter((x) => x.score >= 80)
    .sort((a, b) => b.score - a.score)
    .map((x) => toPlace(x.c));
  if (nameMatches.length > 0) {
    return res.json({ success: true, places: nameMatches.slice(0, 12) });
  }

  // 3) Fall back to OpenStreetMap (all of India).
  let external = [];
  try {
    external = await geocodeIndia(q, 15);
  } catch (err) {
    res.status(502);
    throw new Error("Place search is not available right now. Try again shortly.");
  }
  res.json({ success: true, places: external.slice(0, 15) });
});

// GET /api/places/nearby-osm?latitude=...&longitude=...&radiusKm=...
// Saved copy first, then Geoapify, then the public Overpass servers, then the last saved copy.
const getNearbyOsmPlaces = asyncHandler(async (req, res) => {
  const lat = Number(req.query.latitude);
  const lng = Number(req.query.longitude);
  const radiusKm = Math.min(20, Math.max(0.5, Number(req.query.radiusKm) || 3));

  const result = await getOsmNearby({ lat, lng, radiusKm });
  if (!result) {
    res.status(502);
    throw new Error("OpenStreetMap nearby service is busy right now. Try again shortly.");
  }

  res.json({
    success: true,
    count: result.places.length,
    places: result.places,
    source: result.source,
    stale: result.stale,
  });
});

module.exports = { searchPlaces, getNearbyOsmPlaces };