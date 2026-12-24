const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const Campus = require("../models/Campus");
const AssistantMessage = require("../models/AssistantMessage");
const { normalize, scoreCampus } = require("../utils/fuzzy");
const { geocodeIndia } = require("../utils/geocode");
const haversineDistanceKm = require("../utils/haversine");

const ALLOWED_ROOM_TYPES = new Set(["single", "shared", "flat"]);
const ALLOWED_GENDERS = new Set(["male", "female", "any"]);

let cachedModel = null;
let cachedAt = 0;
const MODEL_CACHE_MS = 60 * 60 * 1000;

async function resolveFlashModel(apiKey) {
  if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL;
  if (cachedModel && Date.now() - cachedAt < MODEL_CACHE_MS) return cachedModel;

  const listRes = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
    {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!listRes.ok) {
    const errData = await listRes.json().catch(() => ({}));
    const msg = errData?.error?.message || `HTTP ${listRes.status}`;
    throw new Error(`Could not list Gemini models (${msg})`);
  }

  const data = await listRes.json();
  const models = (data.models || []).filter((m) =>
    (m.supportedGenerationMethods || []).includes("generateContent")
  );

  const candidates = models
    .map((m) => m.name.replace(/^models\//, ""))
    .filter(
      (id) =>
        id.includes("gemini") &&
        id.includes("flash") &&
        !id.includes("tts") &&
        !id.includes("image") &&
        !id.includes("audio") &&
        !id.includes("thinking") &&
        !id.includes("live") &&
        !id.includes("robotics") &&
        !id.includes("computer-use") &&
        !id.includes("-exp") &&
        !id.includes("1.5") &&
        !id.includes("1.0")
    );

  // Prefer flash-lite first for higher free-tier limits, then flash, newest version first.
  const sorted = candidates.sort((a, b) => {
    const aLite = a.includes("lite") ? 0 : 1;
    const bLite = b.includes("lite") ? 0 : 1;
    if (aLite !== bLite) return aLite - bLite;
    return b.localeCompare(a, undefined, { numeric: true });
  });

  if (!sorted.length) {
    throw new Error("No compatible Gemini Flash model is available for this API key");
  }

  cachedModel = sorted[0];
  cachedAt = Date.now();
  console.log("UniStay assistant using Gemini model:", cachedModel);
  return cachedModel;
}

function sanitizeExtracted(raw) {
  const filters = {};
  if (typeof raw?.minRent === "number" && raw.minRent >= 0) {
    filters.minRent = Math.round(raw.minRent);
  }
  if (typeof raw?.maxRent === "number" && raw.maxRent >= 0) {
    filters.maxRent = Math.round(raw.maxRent);
  }
  if (ALLOWED_ROOM_TYPES.has(raw?.roomType)) {
    filters.roomType = raw.roomType;
  }
  if (ALLOWED_GENDERS.has(raw?.genderPreference)) {
    filters.genderPreference = raw.genderPreference;
  }
  if (typeof raw?.messAvailable === "boolean") {
    filters.messAvailable = raw.messAvailable;
  }

  const placeQuery =
    typeof raw?.placeQuery === "string" && raw.placeQuery.trim()
      ? raw.placeQuery.trim().slice(0, 100)
      : null;

  const maxDistanceKm =
    typeof raw?.maxDistanceKm === "number" && raw.maxDistanceKm > 0
      ? Math.min(20, Math.max(0.5, Number(raw.maxDistanceKm)))
      : 3;

  const reply =
    typeof raw?.reply === "string" && raw.reply.trim()
      ? raw.reply.trim().slice(0, 1500)
      : typeof raw?.summary === "string" && raw.summary.trim()
        ? raw.summary.trim().slice(0, 1500)
        : "";

  const mode = raw?.mode === "search" ? "search" : "chat";

  return { mode, filters, placeQuery, maxDistanceKm, reply };
}

async function resolvePlace(placeQuery, campuses, radius) {
  if (!placeQuery) return null;
  const nq = normalize(placeQuery);

  const areaHit = campuses.find((c) => normalize(c.area) === nq);
  if (areaHit) {
    return {
      name: `${areaHit.name}, ${areaHit.area}`,
      latitude: areaHit.latitude,
      longitude: areaHit.longitude,
      radius,
    };
  }

  const best = campuses
    .map((c) => ({ c, score: scoreCampus(placeQuery, c) }))
    .filter((x) => x.score >= 75)
    .sort((a, b) => b.score - a.score)[0];

  if (best) {
    return {
      name: `${best.c.name}, ${best.c.area}`,
      latitude: best.c.latitude,
      longitude: best.c.longitude,
      radius,
    };
  }

  // Fall back to OpenStreetMap across all of India.
  try {
    const hits = await geocodeIndia(placeQuery);
    if (hits.length > 0) {
      return {
        name: hits[0].name,
        latitude: hits[0].latitude,
        longitude: hits[0].longitude,
        radius,
      };
    }
  } catch (err) {
    console.error("Assistant geocode fallback error:", err.message);
  }

  return null;
}

function toPropertySnapshot(p) {
  return {
    _id: p._id,
    title: p.title,
    address: p.address,
    rent: p.rent,
    roomType: p.roomType,
    images: p.images?.slice(0, 1) || [],
    ...(typeof p.distanceKm === "number" ? { distanceKm: p.distanceKm } : {}),
  };
}

// GET /api/assistant/history
const getHistory = asyncHandler(async (req, res) => {
  const messages = await AssistantMessage.find({ user: req.user._id })
    .sort({ createdAt: 1 })
    .limit(50)
    .lean();
  res.json({ success: true, count: messages.length, messages });
});

// DELETE /api/assistant/history
const clearHistory = asyncHandler(async (req, res) => {
  await AssistantMessage.deleteMany({ user: req.user._id });
  res.json({ success: true, message: "Chat history cleared" });
});

// POST /api/assistant/query  (student or admin)
const queryAssistant = asyncHandler(async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503);
    throw new Error(
      "AI assistant is not configured yet. Add GEMINI_API_KEY in unistay-backend/.env."
    );
  }

  let model;
  try {
    model = await resolveFlashModel(apiKey);
  } catch (err) {
    console.error("Gemini model resolution error:", err);
    res.status(502);
    throw new Error(err.message);
  }

  const [campuses, recentHistory] = await Promise.all([
    Campus.find().lean(),
    AssistantMessage.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const campusList = campuses
    .map((c) => `${c.name} (${c.shortNames.join(", ")}, area: ${c.area})`)
    .join("; ");

  const systemPrompt = [
    "You are UniStay's AI Housing Assistant for college students across India.",
    "Return ONLY valid JSON with these keys:",
    '{"mode": "search"|"chat", "placeQuery": string|null, "maxDistanceKm": number|null, "minRent": number|null, "maxRent": number|null, "roomType": "single"|"shared"|"flat"|null, "genderPreference": "male"|"female"|"any"|null, "messAvailable": boolean|null, "reply": string}.',
    "Featured local campuses: " + (campusList || "Bangalore Institute of Technology (BIT, Basavanagudi)") + ". Other colleges, localities, and cities anywhere in India are supported via OpenStreetMap.",
    "If the user is looking for PGs, hostels, flats, rooms, rent ranges, or places near any college, area, or city in India, set mode to \"search\", extract filters (placeQuery as the clean college/area/city name, boys/men to \"male\", girls/women to \"female\", food/tiffin/mess to messAvailable true), and write a short 1-2 sentence reply.",
    "If the user asks any general or external question (for example: PG deposit norms, commuting tips, how to choose a safe PG, what mess means, lease questions, or general student questions), set mode to \"chat\", set all filter fields to null, and answer clearly and helpfully in \"reply\" (2-5 concise sentences).",
    "Never invent fake property names, fake rents, or fake availability.",
  ].join(" ");

  const historyContents = [];
  for (const m of recentHistory.slice().reverse()) {
    const role = m.role === "assistant" ? "model" : "user";
    if (historyContents.length === 0 && role === "model") continue;
    if (historyContents.length > 0 && historyContents[historyContents.length - 1].role === role) {
      continue;
    }
    historyContents.push({ role, parts: [{ text: m.text }] });
  }
  if (historyContents.length > 0 && historyContents[historyContents.length - 1].role === "user") {
    historyContents.pop();
  }

  const contents = [
    ...historyContents,
    { role: "user", parts: [{ text: req.body.message }] },
  ];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  let geminiRes;
  try {
    geminiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    console.error("Gemini generateContent error:", model, err);
    res.status(502);
    throw new Error(`Could not reach the Gemini service (${model}): ${err.message}`);
  }

  if (!geminiRes.ok) {
    const errBody = await geminiRes.json().catch(() => ({}));
    const detail = errBody?.error?.message || `HTTP ${geminiRes.status}`;
    if (geminiRes.status === 404) cachedModel = null;
    const status = geminiRes.status === 429 ? 429 : 502;
    res.status(status);
    throw new Error(
      status === 429
        ? "AI assistant rate limit reached. Please wait a minute and try again."
        : `Gemini API error (${model}): ${detail}`
    );
  }

  const data = await geminiRes.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    parsed = { mode: "chat", reply: text };
  }

  const { mode, filters, placeQuery, maxDistanceKm, reply: aiReply } = sanitizeExtracted(parsed);
  const place = await resolvePlace(placeQuery, campuses, maxDistanceKm);
  const hasAnyFilter = Boolean(place || Object.keys(filters).length > 0);
  const shouldSearch = mode === "search" || hasAnyFilter;

  let rawProperties = [];
  if (shouldSearch) {
    const dbFilter = { status: "active" };
    if (filters.minRent !== undefined || filters.maxRent !== undefined) {
      dbFilter.rent = {};
      if (filters.minRent !== undefined) dbFilter.rent.$gte = filters.minRent;
      if (filters.maxRent !== undefined) dbFilter.rent.$lte = filters.maxRent;
    }
    if (filters.roomType) dbFilter.roomType = filters.roomType;
    if (filters.genderPreference) dbFilter.genderPreference = filters.genderPreference;
    if (filters.messAvailable !== undefined) dbFilter.messAvailable = filters.messAvailable;

    if (place) {
      dbFilter.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [place.longitude, place.latitude],
          },
          $maxDistance: maxDistanceKm * 1000,
        },
      };
    }

    rawProperties = await Property.find(dbFilter)
      .sort(place ? undefined : { createdAt: -1 })
      .limit(10)
      .lean();
  }

  const properties = place
    ? rawProperties.map((p) => ({
        ...p,
        distanceKm: Number(
          haversineDistanceKm(
            [place.longitude, place.latitude],
            p.location.coordinates
          ).toFixed(2)
        ),
      }))
    : rawProperties;

  const finalMode = shouldSearch ? "search" : "chat";
  const finalFilters = shouldSearch
    ? { ...filters, ...(place ? { radius: maxDistanceKm } : {}) }
    : {};

  const reply =
    aiReply ||
    (shouldSearch
      ? properties.length > 0
        ? `Found ${properties.length} matching listing${properties.length === 1 ? "" : "s"}.`
        : "No active listings matched those filters."
      : "I could not generate an answer for that question. Please try rephrasing it.");

  const snapshots = properties.map(toPropertySnapshot);

  const [userMessage, assistantMessage] = await Promise.all([
    AssistantMessage.create({
      user: req.user._id,
      role: "user",
      text: req.body.message,
    }),
    AssistantMessage.create({
      user: req.user._id,
      role: "assistant",
      mode: finalMode,
      text: reply,
      filters: finalFilters,
      place,
      properties: snapshots,
    }),
  ]);

  res.json({
    success: true,
    mode: finalMode,
    model,
    reply,
    filters: finalFilters,
    place,
    count: snapshots.length,
    properties: snapshots,
    userMessage,
    assistantMessage,
  });
});

module.exports = { getHistory, clearHistory, queryAssistant };
