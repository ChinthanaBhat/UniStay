// Nearby student accommodation from OpenStreetMap data, built to keep working when a free service is down.
// Order: saved copy (fresh for 24 h) -> Geoapify (if a key is set) -> public Overpass servers -> last saved copy (up to 30 days old).
const { fetchOverpass } = require("./overpass");
const haversineDistanceKm = require("./haversine");
const { getCached, setCached } = require("./cache");
const { dedupeNearbyPlaces } = require("./placeDedupe");

const FRESH_MS = 24 * 60 * 60 * 1000;
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const GEOAPIFY_CATEGORIES = [
  "accommodation.hostel",
  "accommodation.guest_house",
  "accommodation.apartment",
  "accommodation.motel",
];

function cacheKeyFor(lat, lng, radiusKm) {
  return `osm:${Number(lat).toFixed(3)},${Number(lng).toFixed(3)},${radiusKm}`;
}

function typeFromName(name, fallback) {
  const n = (name || "").toLowerCase();
  if (/\bpg\b|paying\s*guest/i.test(n)) return "PG / Paying guest";
  if (/hostel/i.test(n)) return "Hostel";
  return fallback;
}

function formatOsmType(tags = {}) {
  const name = tags.name || "";
  if (tags.amenity === "student_accommodation") return "Student accommodation";
  if (tags.amenity === "boarding_house") return "Boarding house";
  if (tags.building === "dormitory") return "Dormitory";
  if (tags.tourism === "guest_house") return "Guest house";
  if (tags.tourism === "apartment") return "Apartment / Stay";
  if (tags.tourism === "hostel") return "Hostel";
  return typeFromName(name, "Accommodation");
}

function finish(places, lat, lng) {
  const unique = dedupeNearbyPlaces(places).map((p) => ({
    ...p,
    distanceKm: Number(haversineDistanceKm([lng, lat], [p.longitude, p.latitude]).toFixed(2)),
  }));
  unique.sort((a, b) => a.distanceKm - b.distanceKm);
  return unique.slice(0, 80);
}

function geoapifyQuery(lat, lng, radiusKm, categories, limit = 100) {
  const key = process.env.GEOAPIFY_API_KEY;
  if (!key) return null;

  const params = new URLSearchParams({
    categories: categories.join(","),
    filter: `circle:${lng},${lat},${Math.round(radiusKm * 1000)}`,
    bias: `proximity:${lng},${lat}`,
    limit: String(limit),
    apiKey: key,
  });

  return fetch(`https://api.geoapify.com/v2/places?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
}

function mapGeoapifyFeatures(data) {
  const places = [];
  (data.features || []).forEach((f, i) => {
    const p = f.properties || {};
    const coords = f.geometry?.coordinates || [];
    const pLat = p.lat ?? coords[1];
    const pLon = p.lon ?? coords[0];
    if (typeof pLat !== "number" || typeof pLon !== "number") return;

    const name = (p.name || "").trim() || "Unnamed student accommodation";
    const categories = p.categories || [];
    let type = "Accommodation";
    if (categories.includes("accommodation.hostel")) type = "Hostel";
    else if (categories.includes("accommodation.guest_house")) type = "Guest house";
    else if (categories.includes("accommodation.apartment")) type = "Apartment / Stay";
    else if (categories.includes("accommodation.motel")) type = "Motel";
    else if (categories.includes("accommodation.hotel")) type = "Lodge / Hotel";

    places.push({
      id: p.place_id || `geoapify-${i}`,
      name,
      type: typeFromName(name, type),
      latitude: pLat,
      longitude: pLon,
      ...(p.formatted || p.address_line2 ? { address: p.formatted || p.address_line2 } : {}),
      osmUrl: `https://www.openstreetmap.org/?mlat=${pLat}&mlon=${pLon}#map=18/${pLat}/${pLon}`,
    });
  });
  return places;
}

// Geoapify Places API (free plan: 3,000 requests a day). Returns null when it cannot be used.
async function fromGeoapify(lat, lng, radiusKm, categories = GEOAPIFY_CATEGORIES) {
  if (!process.env.GEOAPIFY_API_KEY) return null;

  try {
    const response = await geoapifyQuery(lat, lng, radiusKm, categories);
    if (!response) return null;
    if (!response.ok) {
      console.warn(`[geoapify] answered HTTP ${response.status}`);
      return null;
    }
    const data = await response.json();
    return mapGeoapifyFeatures(data);
  } catch (err) {
    console.warn(`[geoapify] failed: ${err.name} ${err.message}`);
    return null;
  }
}

// Public Overpass servers (free, sometimes busy). Returns null when every server fails.
async function fromOverpass(lat, lng, radiusKm) {
  const radiusMeters = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:6];
(
  nwr["tourism"~"^(hostel|guest_house|apartment|motel)$"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["building"="dormitory"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["amenity"~"^(student_accommodation|boarding_house)$"](around:${radiusMeters},${lat},${lng});
  nwr["name"~"(^|[ -])PG([ -]|$)|Paying Guest|Hostel|Student Home|Residency"](around:${radiusMeters},${lat},${lng});
);
out center 120;`;

  let timer;
  const data = await Promise.race([
    fetchOverpass(query, 5500),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), 6000);
    }),
  ]).finally(() => clearTimeout(timer));
  if (!data) return null;

  const places = [];
  for (const el of data.elements || []) {
    const tags = el.tags || {};
    if (tags.highway || tags.railway || tags.public_transport || tags.route) continue;
    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (typeof elLat !== "number" || typeof elLon !== "number") continue;

    places.push({
      id: `${el.type}-${el.id}`,
      name: tags.name?.trim() || "Unnamed student accommodation",
      type: formatOsmType(tags),
      latitude: elLat,
      longitude: elLon,
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  return places;
}

const STAY_NAME_RE =
  /\b(pg|p\.g\.|paying\s*guest|hostel|dormitory|boarding|coliving|co-living|ladies\s*stay|gents\s*stay|student\s*home|mansion)\b/i;

async function fromPhotonNearby(lat, lng, radiusKm) {
  const queries = [
    `q=paying+guest&lat=${lat}&lon=${lng}&limit=25`,
    `q=hostel&osm_tag=tourism:hostel&lat=${lat}&lon=${lng}&limit=25`,
  ];
  const results = await Promise.all(
    queries.map(async (qs) => {
      try {
        const res = await fetch(`https://photon.komoot.io/api/?${qs}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return data.features || [];
      } catch {
        return [];
      }
    })
  );

  const places = [];
  for (const f of results.flat()) {
    const p = f.properties || {};
    const cc = String(p.countrycode || "").toLowerCase();
    if (cc && cc !== "in") continue;
    const [pLon, pLat] = f.geometry?.coordinates || [];
    if (typeof pLat !== "number" || typeof pLon !== "number") continue;
    if (haversineDistanceKm([lng, lat], [pLon, pLat]) > radiusKm) continue;

    const name = String(p.name || "").trim();
    if (!name) continue;
    const isHostelTag = ["hostel", "guest_house", "dormitory"].includes(p.osm_value);
    if (!isHostelTag && !STAY_NAME_RE.test(name)) continue;

    places.push({
      id: `photon-${p.osm_type || "n"}-${p.osm_id || places.length}`,
      name,
      type: typeFromName(name, isHostelTag ? "Hostel" : "PG / Paying guest"),
      latitude: pLat,
      longitude: pLon,
      osmUrl: `https://www.openstreetmap.org/?mlat=${pLat}&mlon=${pLon}#map=18/${pLat}/${pLon}`,
    });
  }
  return places;
}

function readEntry(cached) {
  if (!cached) return null;
  if (Array.isArray(cached)) return { fetchedAt: 0, source: "cache", places: cached }; // older cache format
  return cached;
}

// Returns { places, source, stale } or null when nothing at all is available.
async function getOsmNearby({ lat, lng, radiusKm }) {
  const key = cacheKeyFor(lat, lng, radiusKm);
  const entry = readEntry(await getCached(key));

  if (entry && Date.now() - entry.fetchedAt < FRESH_MS) {
    return { places: entry.places, source: "cache", stale: false };
  }

  let places = await fromGeoapify(lat, lng, radiusKm);
  let source = "geoapify";
  if (!places || places.length === 0) {
    const photonPlaces = await fromPhotonNearby(lat, lng, radiusKm);
    if (photonPlaces.length > 0) {
      places = photonPlaces;
      source = "photon";
    }
  }
  if (!places || places.length === 0) {
    // Geoapify + Photon returned empty/unavailable: fall back to Overpass.
    const fromOsm = await fromOverpass(lat, lng, radiusKm);
    if (fromOsm && fromOsm.length > 0) {
      places = fromOsm;
      source = "overpass";
    }
  }
  if (!places || places.length === 0) {
    // Smaller college towns (e.g. Moodbidri) often tag local stays under broad accommodation/hotels.
    const broad = await fromGeoapify(lat, lng, Math.max(radiusKm, 8), ["accommodation"]);
    if (broad && broad.length > 0) {
      places = broad;
      source = "geoapify";
    }
  }

  if (places) {
    const finished = finish(places, lat, lng);
    await setCached(key, { fetchedAt: Date.now(), source, places: finished }, KEEP_MS);
    return { places: finished, source, stale: false };
  }

  if (entry) return { places: entry.places, source: "stale", stale: true };
  return null;
}

module.exports = { getOsmNearby, cacheKeyFor };