// Shared Unicode-safe normalization and deduplication helpers for areas, campuses, and nearby PGs.

const AREA_ALIASES = {
  "rr nagar": "rajarajeshwari nagar",
  yeswanthpur: "yeshwanthpur",
  malleshwaram: "malleswaram",
  kormangala: "koramangala",
  chamarajpet: "chamrajpet",
  jayanagara: "jayanagar",
  "tilak nagara": "tilak nagar",
  "aramane nagara": "aramane nagar",
  bangalore: "bengaluru",
  "new delhi": "delhi",
};

const AREA_REGEX_GROUPS = {
  "rajarajeshwari nagar": ["Rajarajeshwari Nagar", "RR Nagar", "R.R. Nagar", "R R Nagar"],
  yeshwanthpur: ["Yeshwanthpur", "Yeswanthpur"],
  malleswaram: ["Malleswaram", "Malleshwaram"],
  koramangala: ["Koramangala", "Kormangala"],
  chamrajpet: ["Chamrajpet", "Chamarajpet"],
  jayanagar: ["Jayanagar", "Jayanagara"],
  "tilak nagar": ["Tilak Nagar", "Tilak Nagara"],
  "aramane nagar": ["Aramane Nagar", "Aramane Nagara"],
};

const TRAILING_CITY_RE =
  /,\s*(bengaluru|bangalore|mysuru|mysore|chennai|hyderabad|pune|mumbai|delhi|new delhi|kolkata)\s*$/i;

function normalizePlaceKey(text) {
  return String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=\b[\p{L}])\s+(?=[\p{L}]\b)/gu, "");
}

function normalizeAreaKey(text) {
  const key = normalizePlaceKey(text);
  return AREA_ALIASES[key] || key;
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFlexibleVariant(variant) {
  return String(variant || "")
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (/^[A-Z]{2,4}$/.test(word)) {
        return word.split("").map((ch) => escapeRegex(ch)).join("\\.?\\s*") + "\\.?";
      }
      return escapeRegex(word);
    })
    .join("\\s+");
}

function areaFilterRegex(area) {
  const clean = String(area || "").trim();
  const key = normalizeAreaKey(clean);
  const group = AREA_REGEX_GROUPS[key] || [clean];
  const variants = new Set(group);
  variants.add(clean);
  const patterns = Array.from(variants).map(buildFlexibleVariant);
  return new RegExp(`^(${patterns.join("|")})$`, "i");
}

function campusCoreKey(name) {
  const stripped = String(name || "")
    .replace(TRAILING_CITY_RE, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\bjr\.?\b/gi, "junior")
    .replace(/\bcampus\b/gi, " ")
    .replace(/\bautonomous\b/gi, " ")
    .replace(/^the\s+(?=\S+\s+\S+)/i, "");
  return normalizePlaceKey(stripped);
}

function isSameCampus(a, b) {
  const exactA = normalizePlaceKey(a.name);
  const exactB = normalizePlaceKey(b.name);
  if (!exactA || !exactB) return false;

  const dLat = Math.abs(Number(a.latitude || 0) - Number(b.latitude || 0));
  const dLng = Math.abs(Number(a.longitude || 0) - Number(b.longitude || 0));

  if (exactA === exactB && dLat < 0.015 && dLng < 0.015) return true;

  const coreA = campusCoreKey(a.name);
  const coreB = campusCoreKey(b.name);
  if (coreA && coreA === coreB && dLat < 0.01 && dLng < 0.01) return true;

  return false;
}

function dedupeCampuses(campuses) {
  const merged = [];
  for (const item of campuses) {
    const cleanName = String(item?.name || "").trim();
    if (!cleanName) continue;
    if (merged.some((existing) => isSameCampus(existing, item))) continue;
    merged.push(item);
  }
  return merged;
}

function dedupeNearbyPlaces(places) {
  const kept = [];
  for (const place of places) {
    const key = normalizePlaceKey(place?.name);
    if (!key) continue;
    const matchIdx = kept.findIndex(
      (existing) =>
        normalizePlaceKey(existing.name) === key &&
        Math.abs(Number(existing.latitude || 0) - Number(place.latitude || 0)) < 0.001 &&
        Math.abs(Number(existing.longitude || 0) - Number(place.longitude || 0)) < 0.001
    );
    if (matchIdx !== -1) {
      if (!kept[matchIdx].address && place.address) {
        kept[matchIdx] = { ...kept[matchIdx], address: place.address };
      }
      continue;
    }
    kept.push(place);
  }
  return kept;
}

module.exports = {
  normalizePlaceKey,
  normalizeAreaKey,
  areaFilterRegex,
  campusCoreKey,
  isSameCampus,
  dedupeCampuses,
  dedupeNearbyPlaces,
};
