// India-wide geocoding across multiple OSM/geocoding providers (Photon, Geoapify, Nominatim)
// backed by persistent GeoCache to improve coverage and avoid single-provider downtime.
const { getCached, setCached } = require("./cache");

const CACHE_MS = 60 * 60 * 1000; // 1 hour

async function fromNominatim(q, limit) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("countrycodes", "in");

  const response = await fetch(url, {
    headers: {
      "User-Agent": `UniStay-MCA-Project/1.0 (${process.env.GEOCODER_CONTACT || "no-contact-set"})`,
      "Accept-Language": "en",
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);

  const data = await response.json();
  return data.map((p) => ({
    name: p.display_name,
    latitude: Number(p.lat),
    longitude: Number(p.lon),
    boundingbox: Array.isArray(p.boundingbox) ? p.boundingbox.map(Number) : null,
    type: p.type,
    class: p.class,
    source: "map",
  }));
}

async function fromPhoton(q, limit) {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", String(Math.min(30, limit * 2)));
  url.searchParams.set("lat", "20.5937");
  url.searchParams.set("lon", "78.9629");

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Photon HTTP ${response.status}`);

  const data = await response.json();
  return (data.features || [])
    .filter((f) => {
      const cc = String(f.properties?.countrycode || "").toLowerCase();
      return !cc || cc === "in";
    })
    .map((f) => {
      const p = f.properties || {};
      const [lon, lat] = f.geometry?.coordinates || [];
      if (typeof lat !== "number" || typeof lon !== "number") return null;
      const label = [p.name, p.suburb || p.district, p.city || p.county, p.state]
        .filter(Boolean)
        .join(", ");
      const extent = Array.isArray(f.properties?.extent) && f.properties.extent.length === 4
        ? [f.properties.extent[3], f.properties.extent[1], f.properties.extent[0], f.properties.extent[2]]
        : null;
      return {
        name: label || q,
        latitude: lat,
        longitude: lon,
        boundingbox: extent,
        type: p.osm_value || "place",
        class: p.osm_key || "place",
        source: "photon",
      };
    })
    .filter(Boolean)
    .slice(0, limit);
}

async function fromGeoapify(q, limit) {
  if (!process.env.GEOAPIFY_API_KEY) return [];
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", q);
  url.searchParams.set("filter", "countrycode:in");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("apiKey", process.env.GEOAPIFY_API_KEY);

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Geoapify geocode HTTP ${response.status}`);

  const data = await response.json();
  return (data.features || [])
    .map((f) => {
      const p = f.properties || {};
      const [lon, lat] = f.geometry?.coordinates || [];
      const latitude = p.lat ?? lat;
      const longitude = p.lon ?? lon;
      if (typeof latitude !== "number" || typeof longitude !== "number") return null;
      const bbox = Array.isArray(f.bbox) && f.bbox.length === 4
        ? [f.bbox[1], f.bbox[3], f.bbox[0], f.bbox[2]]
        : null;
      return {
        name: p.formatted || [p.name, p.suburb, p.city, p.state].filter(Boolean).join(", "),
        latitude,
        longitude,
        boundingbox: bbox,
        type: p.result_type || "place",
        class: p.category || "place",
        source: "geoapify",
      };
    })
    .filter(Boolean);
}

function mergePlaces(lists, limit) {
  const unique = [];
  for (const list of lists) {
    for (const p of list) {
      if (!p || typeof p.latitude !== "number" || typeof p.longitude !== "number") continue;
      const existing = unique.find(
        (u) =>
          Math.abs(u.latitude - p.latitude) < 0.003 &&
          Math.abs(u.longitude - p.longitude) < 0.003
      );
      if (existing) {
        if (p.boundingbox && (!existing.boundingbox || p.class === "boundary")) {
          existing.boundingbox = p.boundingbox;
          existing.class = p.class;
        }
        continue;
      }
      unique.push({ ...p });
      if (unique.length >= limit) return unique;
    }
  }
  return unique;
}

async function geocodeIndia(q, limit = 15) {
  const key = `geo2:${String(q).trim().toLowerCase()}|${limit}`;
  const hit = await getCached(key);
  if (hit) return hit;

  const settled = await Promise.allSettled([
    fromGeoapify(q, limit),
    fromPhoton(q, limit),
    fromNominatim(q, limit),
  ]);

  const fulfilled = settled.filter((r) => r.status === "fulfilled").map((r) => r.value);
  if (fulfilled.length === 0) {
    throw new Error("Geocoder responded with an error");
  }

  // Prefer Nominatim/Geoapify boundaries first when bbox is needed, then Photon fills gaps.
  const places = mergePlaces(fulfilled, limit);
  if (places.length > 0) {
    await setCached(key, places, CACHE_MS);
  }
  return places;
}

module.exports = { geocodeIndia };
