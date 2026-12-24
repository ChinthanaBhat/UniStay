// Public Overpass servers are free but often overloaded, so we try several of them
// and print the reason for every failure in the backend terminal.
const DEFAULT_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const TOTAL_BUDGET_MS = 30000; // never keep the student waiting longer than this

function getEndpoints() {
  const custom = (process.env.OVERPASS_URLS || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  return custom.length > 0 ? custom : DEFAULT_ENDPOINTS;
}

async function fetchOverpass(overpassQuery, timeoutMs = 20000) {
  const headers = {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
    "User-Agent": `UniStay-MCA-Project/1.0 (${process.env.GEOCODER_CONTACT || "no-contact-set"})`,
  };
  const body = new URLSearchParams({ data: overpassQuery }).toString();
  const startedAt = Date.now();

  for (const endpoint of getEndpoints()) {
    const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining < 2000) break;
    const host = new URL(endpoint).host;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(Math.min(timeoutMs, remaining)),
      });

      if (!response.ok) {
        console.warn(`[overpass] ${host} answered HTTP ${response.status}`);
        continue;
      }

      const data = await response.json();
      // Overpass sometimes answers 200 with an empty result and a "runtime error" remark when overloaded.
      if (data.remark && /timed out|runtime error|out of memory/i.test(data.remark) && !(data.elements || []).length) {
        console.warn(`[overpass] ${host} reported: ${data.remark}`);
        continue;
      }
      return data;
    } catch (err) {
      console.warn(`[overpass] ${host} failed: ${err.name} ${err.message}`);
    }
  }
  return null;
}

module.exports = { fetchOverpass };