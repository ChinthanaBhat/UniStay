// Multi-provider discovery for areas, universities, and colleges.
// Combines Geoapify Places (when GEOAPIFY_API_KEY is configured), Komoot Photon (free OSM search),
// and public Overpass servers so missing OSM tags or rate limits on one API do not hide results.
const { fetchOverpass } = require("./overpass");
const { geocodeIndia } = require("./geocode");
const haversineDistanceKm = require("./haversine");
const { dedupeCampuses } = require("./placeDedupe");

const NOT_A_COLLEGE =
  /\b(high school|public school|primary school|secondary school|senior secondary|international school|play ?school|kindergarten|anganwadi|nursery|montessori|pre-?school|kendriya vidyalaya|jawahar navodaya)\b/i;

const GENERIC_SCHOOL_SUFFIX =
  /\b(law|business|management|economics|architecture|design|medical|dental|nursing|pharmacy|engineering|film|music|art|graduate)\s+school$/i;

function isValidCampusName(name) {
  const clean = String(name || "").trim();
  if (clean.length < 3 || clean.length > 140) return false;
  if (NOT_A_COLLEGE.test(clean)) return false;
  if (/\bschool$/i.test(clean) && !GENERIC_SCHOOL_SUFFIX.test(clean)) return false;
  return true;
}

async function fetchOverpassWithCap(query, capMs = 5500) {
  let timer;
  try {
    return await Promise.race([
      fetchOverpass(query, capMs - 500),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), capMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function isIndiaFeature(feature) {
  const props = feature?.properties || {};
  const cc = String(props.countrycode || props.country_code || "").toLowerCase();
  const country = String(props.country || "").toLowerCase();
  if (cc) return cc === "in";
  if (country) return country === "india";
  return true;
}

async function resolveCityGeo(city) {
  try {
    const hits = await geocodeIndia(`${city}, India`, 5);
    const hit =
      hits.find((h) => h.boundingbox && h.class === "boundary") ||
      hits.find((h) => h.boundingbox) ||
      hits[0];
    if (hit) return hit;
  } catch {
    // Fallback handled by caller
  }
  return null;
}

// Fetch neighbourhoods/suburbs from Geoapify Places API (when key exists) + Overpass in parallel.
async function fetchCityAreasExternal(city, fallbackCenter = null) {
  const geo = await resolveCityGeo(city);
  const center = geo
    ? { latitude: geo.latitude, longitude: geo.longitude }
    : fallbackCenter;

  const tasks = [];

  // Provider 1: Geoapify Places API (suburbs, districts, neighbourhoods, quarters)
  if (process.env.GEOAPIFY_API_KEY && center) {
    tasks.push(
      (async () => {
        const names = [];
        for (const offset of [0, 100]) {
          const params = new URLSearchParams({
            categories:
              "populated_place.suburb,populated_place.district,populated_place.neighbourhood,populated_place.quarter",
            filter: `circle:${center.longitude},${center.latitude},35000`,
            bias: `proximity:${center.longitude},${center.latitude}`,
            limit: "100",
            offset: String(offset),
            apiKey: process.env.GEOAPIFY_API_KEY,
          });
          const res = await fetch(`https://api.geoapify.com/v2/places?${params.toString()}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) break;
          const data = await res.json();
          const features = data.features || [];
          for (const f of features) {
            const p = f.properties || {};
            const candidates = [p.name, p.suburb, p.district];
            for (const raw of candidates) {
              const name = String(raw || "").trim();
              if (
                name.length >= 2 &&
                name.length <= 60 &&
                name.toLowerCase() !== city.toLowerCase() &&
                !/^ward\s+\d+/i.test(name)
              ) {
                names.push(name);
              }
            }
          }
          if (features.length < 100) break;
        }
        return names;
      })().catch(() => [])
    );
  }

  // Provider 2: Overpass fallback only if Geoapify returned fewer than 20 areas (avoids 30s waits when Overpass is 502/503)
  let areas = tasks.length ? (await Promise.all(tasks)).flat() : [];
  if (areas.length < 20 && geo?.boundingbox?.length === 4) {
    try {
      const [south, north, west, east] = geo.boundingbox;
      const overpassQuery = `[out:json][timeout:6];
(
  node["place"~"^(suburb|neighbourhood|quarter|town)$"]["name"](${south},${west},${north},${east});
  way["place"~"^(suburb|neighbourhood|quarter|town)$"]["name"](${south},${west},${north},${east});
);
out tags 300;`;
      const data = await fetchOverpassWithCap(overpassQuery, 5500);
      if (data?.elements) {
        areas = areas.concat(
          data.elements
            .map((el) => (el.tags?.["name:en"] || el.tags?.name || "").trim())
            .filter(
              (name) =>
                name.length >= 2 &&
                name.length <= 60 &&
                name.toLowerCase() !== city.toLowerCase()
            )
        );
      }
    } catch {
      // Ignore Overpass failure when Geoapify/curated areas already exist
    }
  }

  return areas;
}

// Resolve coordinates for an area or city using multi-provider geocoding, then gather colleges/universities
// within radiusKm from Geoapify, Komoot Photon, and Overpass in parallel.
async function fetchAreaCampusesExternal(city, area, fallbackCenter = null, radiusKm = 8) {
  const cleanArea = String(area || "").trim();
  const query = cleanArea ? (city ? `${cleanArea}, ${city}, India` : `${cleanArea}, India`) : `${city}, India`;
  const hits = await geocodeIndia(query, 3).catch(() => []);
  const areaCenter = hits.length
    ? { latitude: hits[0].latitude, longitude: hits[0].longitude }
    : fallbackCenter;
  if (!areaCenter) {
    return { areaCenter: null, campuses: [] };
  }

  const resolvedLabel = cleanArea || city || "City";
  const tasks = [];

  // Provider 1: Geoapify Places (education.university, education.college)
  if (process.env.GEOAPIFY_API_KEY) {
    tasks.push(
      (async () => {
        const params = new URLSearchParams({
          categories: "education.university,education.college",
          filter: `circle:${areaCenter.longitude},${areaCenter.latitude},${radiusKm * 1000}`,
          bias: `proximity:${areaCenter.longitude},${areaCenter.latitude}`,
          limit: "100",
          apiKey: process.env.GEOAPIFY_API_KEY,
        });
        const res = await fetch(`https://api.geoapify.com/v2/places?${params.toString()}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return (data.features || [])
          .map((f, idx) => {
            const p = f.properties || {};
            const coords = f.geometry?.coordinates || [];
            const lat = p.lat ?? coords[1];
            const lon = p.lon ?? coords[0];
            const name = String(p.name || "").trim();
            if (!isValidCampusName(name) || typeof lat !== "number" || typeof lon !== "number") {
              return null;
            }
            return {
              _id: `geo-${p.place_id || idx}`,
              name,
              shortNames: [],
              area: cleanArea || p.suburb || p.district || resolvedLabel,
              city: city || "India",
              latitude: lat,
              longitude: lon,
              source: "geoapify",
            };
          })
          .filter(Boolean);
      })().catch(() => [])
    );
  }

  // Provider 2: Komoot Photon (fast free OSM search by university + college tags around areaCenter)
  for (const tag of ["amenity:university", "amenity:college"]) {
    tasks.push(
      (async () => {
        const params = new URLSearchParams({
          q: tag.split(":")[1],
          osm_tag: tag,
          lat: String(areaCenter.latitude),
          lon: String(areaCenter.longitude),
          limit: "30",
        });
        const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return (data.features || [])
          .map((f) => {
            if (!isIndiaFeature(f)) return null;
            const p = f.properties || {};
            const [lon, lat] = f.geometry?.coordinates || [];
            const name = String(p.name || "").trim();
            if (!isValidCampusName(name) || typeof lat !== "number" || typeof lon !== "number") {
              return null;
            }
            const distKm = haversineDistanceKm(
              [areaCenter.longitude, areaCenter.latitude],
              [lon, lat]
            );
            if (distKm > 15) return null;
            return {
              _id: `photon-${p.osm_type || "n"}-${p.osm_id || name.toLowerCase().slice(0, 12)}`,
              name,
              shortNames: [],
              area: cleanArea || p.suburb || p.district || resolvedLabel,
              city: city || "India",
              latitude: lat,
              longitude: lon,
              source: "photon",
            };
          })
          .filter(Boolean);
      })().catch(() => [])
    );
  }

  // Provider 3: Overpass fallback (with 5.5s cap) when Geoapify + Photon returned fewer than 15 results
  let campuses = (await Promise.all(tasks)).flat();
  if (campuses.length < 15) {
    try {
      const overpassQuery = `[out:json][timeout:6];
(
  nwr["amenity"~"^(university|college|research_institute)$"]["name"](around:${radiusKm * 1000},${areaCenter.latitude},${areaCenter.longitude});
  nwr["building"~"^(university|college)$"]["name"](around:${radiusKm * 1000},${areaCenter.latitude},${areaCenter.longitude});
);
out center 180;`;
      const data = await fetchOverpassWithCap(overpassQuery, 5500);
      if (data?.elements) {
        campuses = campuses.concat(
          data.elements
            .map((el) => {
              const lat = el.lat ?? el.center?.lat;
              const lon = el.lon ?? el.center?.lon;
              const name = (el.tags?.["name:en"] || el.tags?.name || "").trim();
              if (!isValidCampusName(name) || typeof lat !== "number" || typeof lon !== "number") {
                return null;
              }
              return {
                _id: `osm-${el.type}-${el.id}`,
                name,
                shortNames: [],
                area: resolvedLabel,
                city: city || "India",
                latitude: lat,
                longitude: lon,
                source: "osm",
              };
            })
            .filter(Boolean)
        );
      }
    } catch {
      // Fall back to Geoapify + Photon + DB
    }
  }

  return { areaCenter, campuses: dedupeCampuses(campuses) };
}

module.exports = {
  isValidCampusName,
  fetchCityAreasExternal,
  fetchAreaCampusesExternal,
};
