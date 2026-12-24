// Helpers for loading colleges from Geoapify into the Campus collection.

const NOT_A_COLLEGE = /\b(high school|public school|primary school|secondary school|senior secondary|international school|play ?school|kindergarten|anganwadi|nursery|montessori)\b/i;
const NEAR_DEGREES = 0.01; // about 1 km: the same name this close by is the same college

// Geoapify bills 1 credit for up to 20 places, then 1 extra credit for every 20 places returned.
function creditCost(count) {
  return count <= 20 ? 1 : 1 + Math.ceil(count / 20);
}

function cleanText(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

// Picks the neighbourhood name for the "Area" dropdown from the address parts Geoapify returns.
function pickArea(props, city) {
  const candidates = [props.suburb, props.district, props.neighbourhood, props.quarter, props.city_district, props.county];
  for (const c of candidates) {
    const clean = cleanText(c, 80);
    if (clean.length >= 2 && clean.toLowerCase() !== String(city).toLowerCase()) return clean;
  }
  return "Other areas";
}

// Turns one Geoapify place into a Campus document, or null if it should be skipped.
function featureToCampus(feature, city) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates || [];
  const latitude = props.lat ?? coords[1];
  const longitude = props.lon ?? coords[0];
  const name = cleanText(props.name, 120);

  if (name.length < 3) return null;
  if (NOT_A_COLLEGE.test(name)) return null;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;

  return {
    name,
    shortNames: [],
    area: pickArea(props, city),
    city,
    latitude,
    longitude,
    source: "import",
  };
}

function isNear(a, b) {
  return Math.abs(a.latitude - b.latitude) < NEAR_DEGREES && Math.abs(a.longitude - b.longitude) < NEAR_DEGREES;
}

// Removes repeats and gives colleges that share a name (but are in different places) distinct names,
// because the Campus collection requires every name to be unique.
function prepareForInsert(existing, candidates) {
  const byName = new Map(); // lowercase name -> list of { latitude, longitude }
  const add = (c) => {
    const key = c.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push({ latitude: c.latitude, longitude: c.longitude });
  };
  existing.forEach(add);

  const toInsert = [];
  let skipped = 0;

  for (const c of candidates) {
    const key = c.name.toLowerCase();
    const same = byName.get(key);

    if (same && same.some((p) => isNear(p, c))) {
      skipped += 1; // already have this college
      continue;
    }

    let finalName = c.name;
    if (same) {
      // same name, different place: make the name unique
      const withArea = `${c.name} (${c.area})`;
      const withCity = `${c.name}, ${c.city}`;
      if (!byName.has(withArea.toLowerCase())) finalName = withArea;
      else if (!byName.has(withCity.toLowerCase())) finalName = withCity;
      else {
        skipped += 1;
        continue;
      }
    }

    const doc = { ...c, name: finalName };
    add(doc);
    if (finalName !== c.name) add({ ...c, name: c.name }); // remember the plain name too
    toInsert.push(doc);
  }

  return { toInsert, skipped };
}

module.exports = { creditCost, pickArea, featureToCampus, prepareForInsert };