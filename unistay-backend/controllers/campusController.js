const asyncHandler = require("express-async-handler");
const Campus = require("../models/Campus");
const { getCached, setCached } = require("../utils/cache");
const {
  getCityCenter,
  getCuratedAreas,
  getCuratedAreaColleges,
} = require("../utils/campusCatalog");
const { fetchCityAreasExternal, fetchAreaCampusesExternal } = require("../utils/campusProviders");
const {
  normalizeAreaKey,
  areaFilterRegex,
  dedupeCampuses,
} = require("../utils/placeDedupe");

const DEFAULT_CITIES = [
  "Bengaluru",
  "Chennai",
  "Delhi",
  "Hyderabad",
  "Kolkata",
  "Mumbai",
  "Mysuru",
  "Pune",
];

const CACHE_MS = 6 * 60 * 60 * 1000; // 6 hours
const pendingRefreshes = new Set();

function withTimeout(promise, ms, fallback) {
  let timer;
  return Promise.race([
    Promise.resolve(promise).catch(() => fallback),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

function refreshInBackground(key, task) {
  if (pendingRefreshes.has(key)) return;
  pendingRefreshes.add(key);
  Promise.resolve()
    .then(task)
    .catch(() => null)
    .finally(() => pendingRefreshes.delete(key));
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cityFilterRegex(city) {
  const c = String(city || "").trim().toLowerCase();
  if (c === "bengaluru" || c === "bangalore") return /^(Bengaluru|Bangalore)$/i;
  if (c === "delhi" || c === "new delhi") return /^(Delhi|New Delhi)$/i;
  return new RegExp(`^${escapeRegex(city)}$`, "i");
}

// "Bangalore" and "Bengaluru", "New Delhi" and "Delhi" are the same city in the dropdown.
function canonicalCity(name) {
  const clean = String(name || "").trim();
  const lower = clean.toLowerCase();
  if (lower === "bangalore") return "Bengaluru";
  if (lower === "new delhi") return "Delhi";
  return clean;
}

function averagePoint(campuses) {
  if (!campuses.length) return null;
  const n = campuses.length;
  return {
    latitude: campuses.reduce((sum, c) => sum + c.latitude, 0) / n,
    longitude: campuses.reduce((sum, c) => sum + c.longitude, 0) / n,
  };
}

function mergeUniqueStrings(lists) {
  const seen = new Map();
  for (const list of lists) {
    for (const item of list) {
      const clean = String(item || "").trim();
      if (!clean) continue;
      const key = normalizeAreaKey(clean);
      if (key && !seen.has(key)) seen.set(key, clean);
    }
  }
  return Array.from(seen.values()).sort((a, b) => {
    if (a.toLowerCase() === "other areas") return 1;
    if (b.toLowerCase() === "other areas") return -1;
    return a.localeCompare(b);
  });
}

// GET /api/campuses/cities
const listCities = asyncHandler(async (req, res) => {
  const dbCities = await withTimeout(Campus.distinct("city"), 2500, []);
  const cities = mergeUniqueStrings([DEFAULT_CITIES, dbCities.map(canonicalCity)]);
  res.set("Cache-Control", "public, max-age=300");
  res.json({ success: true, cities });
});

// GET /api/campuses/areas?city=Bengaluru
const listAreas = asyncHandler(async (req, res) => {
  const city = (req.query.city || "").trim();
  const dbFilter = city ? { city: cityFilterRegex(city) } : {};
  const dbAreas = await withTimeout(Campus.distinct("area", dbFilter), 2500, []);

  if (!city) {
    res.set("Cache-Control", "public, max-age=300");
    return res.json({ success: true, areas: mergeUniqueStrings([dbAreas]) });
  }

  const curatedAreas = getCuratedAreas(city);
  const cacheKey = `areas:v3:${city.toLowerCase()}`;
  let externalAreas = await withTimeout(getCached(cacheKey), 1500, null);

  const hasInstantAreas = curatedAreas.length > 0 || dbAreas.length >= 5 || Boolean(externalAreas);
  if (!externalAreas) {
    const loader = async () => {
      const fresh = await fetchCityAreasExternal(city, getCityCenter(city));
      if (fresh.length > 0) await setCached(cacheKey, fresh, CACHE_MS);
      return fresh;
    };

    if (hasInstantAreas) {
      // Never block slow mobile/low-internet users when instant curated/DB areas already exist.
      refreshInBackground(cacheKey, loader);
      externalAreas = [];
    } else {
      externalAreas = await withTimeout(loader(), 3500, []);
    }
  }

  res.set("Cache-Control", "public, max-age=300");
  res.json({
    success: true,
    areas: mergeUniqueStrings([curatedAreas, dbAreas, externalAreas || []]),
  });
});

// GET /api/campuses?city=Bengaluru&area=Basavanagudi
const listCampuses = asyncHandler(async (req, res) => {
  const city = (req.query.city || "").trim();
  const area = (req.query.area || "").trim();

  const filter = {};
  if (city) filter.city = cityFilterRegex(city);
  if (area) filter.area = areaFilterRegex(area);

  const dbCampuses = await withTimeout(
    Campus.find(filter)
      .select("name shortNames area city latitude longitude")
      .sort({ name: 1 })
      .lean(),
    2500,
    []
  );

  if (!area) {
    res.set("Cache-Control", "public, max-age=300");
    return res.json({ success: true, campuses: dbCampuses });
  }

  const curated = getCuratedAreaColleges(city, area);
  const cacheKey = `colleges:v3:${city.toLowerCase()}|${area.toLowerCase()}`;
  let external = await withTimeout(getCached(cacheKey), 1500, null);

  const hasInstantCampuses =
    dbCampuses.length > 0 || curated.campuses.length > 0 || Boolean(external);

  if (!external) {
    const loader = async () => {
      const fresh = await fetchAreaCampusesExternal(city, area);
      if (fresh.campuses.length > 0 || fresh.areaCenter) {
        await setCached(cacheKey, fresh, CACHE_MS);
      }
      return fresh;
    };

    if (hasInstantCampuses) {
      refreshInBackground(cacheKey, loader);
      external = { campuses: [], areaCenter: curated.areaCenter };
    } else {
      external = await withTimeout(loader(), 4000, {
        campuses: [],
        areaCenter: curated.areaCenter,
      });
    }
  }

  const extCampuses = external?.campuses || [];
  const merged = dedupeCampuses([...dbCampuses, ...curated.campuses, ...extCampuses]);
  merged.sort((a, b) => a.name.localeCompare(b.name));

  const areaCenter =
    external?.areaCenter || curated.areaCenter || averagePoint(merged);

  res.set("Cache-Control", "public, max-age=300");
  res.json({ success: true, campuses: merged, areaCenter });
});

module.exports = { listCities, listAreas, listCampuses };
