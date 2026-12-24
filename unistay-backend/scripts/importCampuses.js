// Loads colleges and universities for major Indian cities into your database (Campus collection)
// using the Geoapify Places API, so the City > Area > College dropdowns work for every city.
//
//   npm run import-campuses                      imports every city in the list below
//   npm run import-campuses -- --only Mysuru,Pune   imports just those cities (good for a first test)
//   npm run import-campuses -- --city "Siliguri" --lat 26.7271 --lng 88.3953 --radius 10   adds one more city
//   npm run import-campuses -- --dry-run         shows what it would add without saving
//   npm run import-campuses -- --debug           also prints the raw data of the first place found
//   npm run import-campuses -- --force           re-imports cities that were already imported
//
// It needs GEOAPIFY_API_KEY in .env. The free plan allows 3,000 credits a day. Each city costs a few
// credits, and the script stops at 2,500 credits per run (change with --max-credits). Run it again the
// next day to continue: cities that were already imported are skipped.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Campus = require("../models/Campus");
const { creditCost, featureToCampus, prepareForInsert } = require("../utils/campusImport");

// name shown in the dropdown, centre of the city, search radius in km
const CITIES = [
  // Karnataka
  ["Bengaluru", 12.9716, 77.5946, 40], ["Mysuru", 12.2958, 76.6394, 15], ["Mangaluru", 12.9141, 74.856, 15],
  ["Hubballi-Dharwad", 15.3647, 75.124, 15], ["Belagavi", 15.8497, 74.4977, 10], ["Kalaburagi", 17.3297, 76.8343, 10],
  ["Davanagere", 14.4644, 75.9218, 8], ["Tumakuru", 13.3379, 77.1173, 8], ["Shivamogga", 13.9299, 75.5681, 8],
  ["Udupi-Manipal", 13.3409, 74.7421, 10],
  // Tamil Nadu and Puducherry
  ["Chennai", 13.0827, 80.2707, 25], ["Coimbatore", 11.0168, 76.9558, 15], ["Madurai", 9.9252, 78.1198, 12],
  ["Tiruchirappalli", 10.7905, 78.7047, 12], ["Vellore", 12.9165, 79.1325, 10], ["Salem", 11.6643, 78.146, 10],
  ["Thanjavur", 10.787, 79.1378, 8], ["Chengalpattu", 12.6819, 79.9888, 15], ["Puducherry", 11.9416, 79.8083, 10],
  // Telangana and Andhra Pradesh
  ["Hyderabad", 17.385, 78.4867, 25], ["Warangal", 17.9689, 79.5941, 10], ["Visakhapatnam", 17.6868, 83.2185, 15],
  ["Vijayawada", 16.5062, 80.648, 12], ["Guntur", 16.3067, 80.4365, 10], ["Tirupati", 13.6288, 79.4192, 10],
  ["Kakinada", 16.9891, 82.2475, 8], ["Nellore", 14.4426, 79.9865, 8],
  // Kerala
  ["Kochi", 9.9312, 76.2673, 15], ["Thiruvananthapuram", 8.5241, 76.9366, 15], ["Kozhikode", 11.2588, 75.7804, 12],
  ["Thrissur", 10.5276, 76.2144, 10], ["Kottayam", 9.5916, 76.5222, 10], ["Kannur", 11.8745, 75.3704, 8],
  // Maharashtra and Goa
  ["Mumbai", 19.076, 72.8777, 25], ["Navi Mumbai", 19.033, 73.0297, 12], ["Pune", 18.5204, 73.8567, 22],
  ["Nagpur", 21.1458, 79.0882, 15], ["Nashik", 19.9975, 73.7898, 12], ["Chhatrapati Sambhajinagar", 19.8762, 75.3433, 12],
  ["Kolhapur", 16.705, 74.2433, 10], ["Goa", 15.4909, 73.8278, 20],
  // Delhi NCR and the north
  ["Delhi", 28.6139, 77.209, 25], ["Noida", 28.5355, 77.391, 10], ["Gurugram", 28.4595, 77.0266, 12],
  ["Ghaziabad", 28.6692, 77.4538, 10], ["Faridabad", 28.4089, 77.3178, 10], ["Chandigarh", 30.7333, 76.7794, 12],
  ["Ludhiana", 30.901, 75.8573, 10], ["Amritsar", 31.634, 74.8723, 10], ["Jalandhar", 31.326, 75.5762, 8],
  ["Patiala", 30.3398, 76.3869, 8], ["Dehradun", 30.3165, 78.0322, 12], ["Roorkee", 29.8543, 77.888, 8],
  ["Shimla", 31.1048, 77.1734, 8], ["Jammu", 32.7266, 74.857, 10], ["Srinagar", 34.0837, 74.7973, 10],
  // Rajasthan
  ["Jaipur", 26.9124, 75.7873, 20], ["Jodhpur", 26.2389, 73.0243, 10], ["Udaipur", 24.5854, 73.7125, 10],
  ["Kota", 25.2138, 75.8648, 10], ["Ajmer", 26.4499, 74.6399, 8], ["Bikaner", 28.0229, 73.3119, 8],
  // Uttar Pradesh
  ["Lucknow", 26.8467, 80.9462, 18], ["Kanpur", 26.4499, 80.3319, 15], ["Varanasi", 25.3176, 82.9739, 12],
  ["Prayagraj", 25.4358, 81.8463, 12], ["Agra", 27.1767, 78.0081, 12], ["Meerut", 28.9845, 77.7064, 10],
  ["Aligarh", 27.8974, 78.088, 8], ["Bareilly", 28.367, 79.4304, 8], ["Gorakhpur", 26.7606, 83.3732, 8],
  // Madhya Pradesh and Chhattisgarh
  ["Bhopal", 23.2599, 77.4126, 15], ["Indore", 22.7196, 75.8577, 15], ["Gwalior", 26.2183, 78.1828, 10],
  ["Jabalpur", 23.1815, 79.9864, 10], ["Raipur", 21.2514, 81.6296, 12],
  // Gujarat
  ["Ahmedabad", 23.0225, 72.5714, 20], ["Gandhinagar", 23.2156, 72.6369, 8], ["Surat", 21.1702, 72.8311, 15],
  ["Vadodara", 22.3072, 73.1812, 12], ["Rajkot", 22.3039, 70.8022, 12],
  // East and north-east
  ["Kolkata", 22.5726, 88.3639, 22], ["Durgapur", 23.5204, 87.3119, 8], ["Bhubaneswar", 20.2961, 85.8245, 12],
  ["Cuttack", 20.4625, 85.883, 8], ["Rourkela", 22.2604, 84.8536, 8], ["Patna", 25.5941, 85.1376, 14],
  ["Ranchi", 23.3441, 85.3096, 12], ["Jamshedpur", 22.8046, 86.2029, 10], ["Guwahati", 26.1445, 91.7362, 14],
  ["Imphal", 24.817, 93.9368, 8], ["Shillong", 25.5788, 91.8933, 8], ["Agartala", 23.8315, 91.2868, 8],
].map(([city, lat, lng, radiusKm]) => ({ city, lat, lng, radiusKm }));

const PAGE = 500;
const MAX_PAGES = 4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

async function fetchPage({ lat, lng, radiusKm }, offset) {
  const params = new URLSearchParams({
    categories: "education.college,education.university",
    filter: `circle:${lng},${lat},${Math.round(radiusKm * 1000)}`,
    bias: `proximity:${lng},${lat}`,
    limit: String(PAGE),
    offset: String(offset),
    apiKey: process.env.GEOAPIFY_API_KEY,
  });
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const res = await fetch(`https://api.geoapify.com/v2/places?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(30000),
    });
    if (res.status === 401 || res.status === 403) throw Object.assign(new Error(`Geoapify rejected the key (HTTP ${res.status})`), { fatal: true });
    if (res.status === 429 && attempt === 1) {
      await sleep(6000);
      continue;
    }
    if (!res.ok) throw new Error(`Geoapify answered HTTP ${res.status}`);
    return (await res.json()).features || [];
  }
  return [];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!process.env.GEOAPIFY_API_KEY) {
    console.error("GEOAPIFY_API_KEY is missing in .env. Add your free key from geoapify.com first.");
    process.exit(1);
  }

  let cities = CITIES;
  if (args.city && args.lat && args.lng) {
    cities = [{ city: String(args.city), lat: Number(args.lat), lng: Number(args.lng), radiusKm: Number(args.radius) || 10 }];
  } else if (args.only) {
    const wanted = String(args.only).split(",").map((s) => s.trim().toLowerCase());
    cities = CITIES.filter((c) => wanted.includes(c.city.toLowerCase()));
    if (cities.length === 0) {
      console.error("None of those names are in the list. Check the spelling, or add a city with --city --lat --lng.");
      process.exit(1);
    }
  }

  const maxCredits = Number(args["max-credits"]) || 2500;
  const dryRun = Boolean(args["dry-run"]);

  await connectDB();
  const existing = await Campus.find().select("name city latitude longitude source").lean();
  const done = new Set(existing.filter((c) => c.source === "import").map((c) => c.city.toLowerCase()));

  let credits = 0;
  let added = 0;
  const notDone = [];

  for (const c of cities) {
    if (!args.force && done.has(c.city.toLowerCase())) {
      console.log(`skip    ${c.city} (already imported)`);
      continue;
    }
    if (credits + 30 > maxCredits) {
      notDone.push(c.city);
      continue;
    }

    try {
      const features = [];
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const got = await fetchPage(c, page * PAGE);
        credits += creditCost(got.length);
        features.push(...got);
        await sleep(400);
        if (got.length < PAGE) break;
      }

      if (args.debug && features[0]) console.log("   first place found:", JSON.stringify(features[0].properties, null, 2));

      const candidates = features.map((f) => featureToCampus(f, c.city)).filter(Boolean);
      const { toInsert, skipped } = prepareForInsert(existing, candidates);
      const areas = new Set(toInsert.map((d) => d.area));

      if (!dryRun && toInsert.length > 0) {
        try {
          await Campus.insertMany(toInsert, { ordered: false });
        } catch (err) {
          if (!err.writeErrors) throw err; // some rows were duplicates, the rest were saved
        }
      }
      existing.push(...toInsert);
      added += toInsert.length;
      console.log(`${dryRun ? "would add" : "added  "} ${c.city}: ${toInsert.length} colleges in ${areas.size} areas (${skipped} repeats skipped)`);
    } catch (err) {
      console.log(`failed  ${c.city}: ${err.message}`);
      if (err.fatal) break;
    }
  }

  console.log(`\nDone. ${added} colleges ${dryRun ? "found" : "saved"}. About ${credits} Geoapify credits used.`);
  if (notDone.length > 0) {
    console.log(`Stopped before using too many credits. Run the same command tomorrow for: ${notDone.join(", ")}`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Import failed:", err.message);
  await mongoose.disconnect().catch(() => null);
  process.exit(1);
});