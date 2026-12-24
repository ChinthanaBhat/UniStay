// Fills the nearby-places cache for your own listed campuses, so students never wait on (or hit a busy) public server.
// Run it before a demo or deployment:  npm run warm-osm
// Colleges loaded by npm run import-campuses are skipped (there can be thousands, and each lookup uses Geoapify credits).
// To warm one city instead:  npm run warm-osm -- --city Mysuru
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Campus = require("../models/Campus");
const { getOsmNearby } = require("../utils/osmNearby");

const RADII_KM = [3]; // the default search radius in the app
const PAUSE_MS = 1500; // be polite to the free services

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await connectDB();
  const cityArg = process.argv.indexOf("--city");
  const city = cityArg > -1 ? process.argv[cityArg + 1] : "";
  const filter = {
    source: { $ne: "import" },
    ...(city
      ? { city: new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
      : {}),
  };
  const campuses = await Campus.find(filter).lean();
  console.log(`Warming nearby-places cache for ${campuses.length} campuses...`);

  let ok = 0;
  let failed = 0;
  for (const c of campuses) {
    for (const radiusKm of RADII_KM) {
      const result = await getOsmNearby({ lat: c.latitude, lng: c.longitude, radiusKm });
      if (result && !result.stale) {
        ok += 1;
        console.log(`ok     ${c.name} (${radiusKm} km): ${result.places.length} places via ${result.source}`);
        if (result.source !== "cache") await sleep(PAUSE_MS);
      } else {
        failed += 1;
        console.log(`failed ${c.name} (${radiusKm} km): ${result ? "only an old copy is available" : "no data"}`);
        await sleep(PAUSE_MS);
      }
    }
  }
  console.log(`Done. ${ok} ready, ${failed} could not be refreshed (run again later).`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Warm-up failed:", err.message);
  await mongoose.disconnect().catch(() => null);
  process.exit(1);
});