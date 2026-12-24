const {
  getCuratedStates,
  getCuratedDistricts,
  getCuratedCities,
  getCuratedAreas,
  getCityCenter,
  getCuratedAreaColleges,
} = require("../utils/campusCatalog");
const {
  isValidCampusName,
  fetchCityAreasExternal,
  fetchAreaCampusesExternal,
} = require("../utils/campusProviders");
const { geocodeIndia } = require("../utils/geocode");
const {
  normalizeAreaKey,
  areaFilterRegex,
  dedupeCampuses,
} = require("../utils/placeDedupe");

describe("curated campus catalog and multi-provider discovery", () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
    delete process.env.GEOAPIFY_API_KEY;
    jest.restoreAllMocks();
  });

  test("returns curated Bengaluru areas for Bengaluru and Bangalore aliases", () => {
    const blr = getCuratedAreas("Bengaluru");
    expect(blr.length).toBeGreaterThanOrEqual(120);
    expect(blr).toEqual(
      expect.arrayContaining([
        "BTM Layout",
        "HSR Layout",
        "Koramangala",
        "Whitefield",
        "Electronic City",
        "Yelahanka",
        "Basavanagudi",
        "Kumaraswamy Layout",
        "Thanisandra",
        "Rajarajeshwari Nagar",
        "CV Raman Nagar",
        "Bilekahalli",
        "Uttarahalli",
      ])
    );
    expect(getCuratedAreas("Bangalore")).toEqual(blr);
    expect(getCityCenter("bangalore")).toEqual({ latitude: 12.9716, longitude: 77.5946 });

    const basava = getCuratedAreaColleges("Bengaluru", "Basavanagudi");
    expect(basava.areaCenter).toEqual({ latitude: 12.9422, longitude: 77.5738 });
    expect(basava.campuses.map((c) => c.name)).toContain("Bangalore Institute of Technology");
  });

  test("filters schools out while keeping universities and colleges", () => {
    expect(isValidCampusName("National Public School")).toBe(false);
    expect(isValidCampusName("Government School")).toBe(false);
    expect(isValidCampusName("University Law School")).toBe(true);
    expect(isValidCampusName("Christ University")).toBe(true);
    expect(isValidCampusName("Bangalore Institute of Technology")).toBe(true);
  });

  test("fetchAreaCampusesExternal merges Geoapify, Photon (India-only), and Overpass results", async () => {
    process.env.GEOAPIFY_API_KEY = "test-key";
    global.fetch = jest.fn(async (url) => {
      const s = String(url);
      if (s.includes("v1/geocode/search")) {
        return {
          ok: true,
          json: async () => ({
            features: [{ properties: { formatted: "Koramangala, Bengaluru", lat: 12.935, lon: 77.624 } }],
          }),
        };
      }
      if (s.includes("v2/places")) {
        return {
          ok: true,
          json: async () => ({
            features: [
              { properties: { name: "St. John's Medical College", lat: 12.929, lon: 77.621, place_id: "g1" } },
              { properties: { name: "Delhi Public School", lat: 12.93, lon: 77.62, place_id: "g2" } },
            ],
          }),
        };
      }
      if (s.includes("photon.komoot.io")) {
        return {
          ok: true,
          json: async () => ({
            features: [
              {
                properties: { name: "Jyoti Nivas College", countrycode: "IN", osm_type: "way", osm_id: 11 },
                geometry: { coordinates: [77.618, 12.934] },
              },
              {
                properties: { name: "Harvard University", countrycode: "US", osm_type: "node", osm_id: 12 },
                geometry: { coordinates: [-71.116, 42.377] },
              },
            ],
          }),
        };
      }
      if (s.includes("overpass")) {
        return {
          ok: true,
          json: async () => ({
            elements: [
              { type: "way", id: 99, lat: 12.933, lon: 77.625, tags: { name: "Vemana Institute of Technology" } },
            ],
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const out = await fetchAreaCampusesExternal("Bengaluru", "Koramangala");
    const names = out.campuses.map((c) => c.name);
    expect(out.areaCenter).toEqual({ latitude: 12.935, longitude: 77.624 });
    expect(names).toEqual(
      expect.arrayContaining([
        "St. John's Medical College",
        "Jyoti Nivas College",
        "Vemana Institute of Technology",
      ])
    );
    expect(names).not.toContain("Delhi Public School");
    expect(names).not.toContain("Harvard University");
  });

  test("geocodeIndia falls back cleanly to Photon when Nominatim is unavailable", async () => {
    global.fetch = jest.fn(async (url) => {
      const s = String(url);
      if (s.includes("photon.komoot.io")) {
        return {
          ok: true,
          json: async () => ({
            features: [
              {
                properties: { name: "Dayananda Sagar University", city: "Bengaluru", state: "Karnataka", countrycode: "IN" },
                geometry: { coordinates: [77.641, 12.889] },
              },
            ],
          }),
        };
      }
      throw new Error("Upstream offline");
    });

    const hits = await geocodeIndia("Dayananda Sagar University lookup test", 5);
    expect(hits.length).toBe(1);
    expect(hits[0].name).toContain("Dayananda Sagar University");
    expect(hits[0].source).toBe("photon");
  });

  test("fetchCityAreasExternal combines Geoapify and Overpass area names", async () => {
    process.env.GEOAPIFY_API_KEY = "test-key";
    global.fetch = jest.fn(async (url) => {
      const s = String(url);
      if (s.includes("nominatim")) {
        return {
          ok: true,
          json: async () => [
            { display_name: "Bengaluru, India", lat: "12.97", lon: "77.59", boundingbox: ["12.8", "13.1", "77.4", "77.8"], class: "boundary" },
          ],
        };
      }
      if (s.includes("v2/places")) {
        return {
          ok: true,
          json: async () => ({ features: [{ properties: { name: "HSR Layout", suburb: "HSR Layout" } }] }),
        };
      }
      if (s.includes("overpass")) {
        return {
          ok: true,
          json: async () => ({ elements: [{ tags: { name: "Bellandur" } }] }),
        };
      }
      return { ok: false, status: 404 };
    });

    const areas = await fetchCityAreasExternal("TestCityForCacheBypass", { latitude: 12.97, longitude: 77.59 });
    expect(areas).toEqual(expect.arrayContaining(["HSR Layout", "Bellandur"]));
  });

  test("deduplicates dotted/aliased areas and duplicate campus variants without merging distinct branches", () => {
    const blr = getCuratedAreas("Bengaluru");
    const uniqueKeys = new Set(blr.map(normalizeAreaKey));
    expect(uniqueKeys.size).toBe(blr.length);
    expect(getCuratedAreaColleges("Bengaluru", "Rajarajeshwari Nagar").campuses.map((c) => c.name)).toContain(
      "RNS Institute of Technology"
    );

    const rtRegex = areaFilterRegex("RT Nagar");
    expect(rtRegex.test("R.T Nagar")).toBe(true);
    expect(rtRegex.test("R.T. Nagar")).toBe(true);
    expect(areaFilterRegex("Rajarajeshwari Nagar").test("RR Nagar")).toBe(true);

    const merged = dedupeCampuses([
      { name: "Christ University", latitude: 12.9344, longitude: 77.6062 },
      { name: "Christ University (S.G Palya)", latitude: 12.9338, longitude: 77.6052 },
      { name: "Christ University, Bengaluru", latitude: 12.9338, longitude: 77.6052 },
      { name: "MS Ramaiah Institute of Technology", latitude: 13.0309, longitude: 77.5647 },
      { name: "M S Ramaiah Institute of Technology", latitude: 13.0309, longitude: 77.5647 },
      { name: "Sri Chaitanya Jr. College", latitude: 17.4424, longitude: 78.4438 },
      { name: "Sri Chaitanya Jr.College", latitude: 17.4847, longitude: 78.4109 },
      { name: "Maharani Cluster University", latitude: 12.9796, longitude: 77.5837 },
      { name: "Maharani's Science College for Women", latitude: 12.9796, longitude: 77.584 },
    ]);
    expect(merged.map((c) => c.name)).toEqual([
      "Christ University",
      "MS Ramaiah Institute of Technology",
      "Sri Chaitanya Jr. College",
      "Sri Chaitanya Jr.College",
      "Maharani Cluster University",
      "Maharani's Science College for Women",
    ]);
  });

  test("supports State -> District -> City -> Area -> College discovery including Moodbidri", () => {
    const states = getCuratedStates();
    expect(states).toContain("Karnataka");
    const districts = getCuratedDistricts("Karnataka");
    expect(districts).toHaveLength(31);
    expect(districts).toEqual(
      expect.arrayContaining([
        "Bagalkote",
        "Bengaluru Rural",
        "Bengaluru Urban",
        "Dakshina Kannada",
        "Hassan",
        "Kodagu",
        "Mandya",
        "Mysuru",
        "Udupi",
        "Uttara Kannada",
        "Vijayanagara",
      ])
    );
    const dkCities = getCuratedCities({ state: "Karnataka", district: "Dakshina Kannada" });
    expect(dkCities).toEqual(expect.arrayContaining(["Mangaluru", "Moodbidri", "Puttur", "Sullia"]));

    const moodAll = getCuratedAreaColleges("Moodbidri", "");
    expect(moodAll.campuses.map((c) => c.name)).toContain(
      "Alva's Institute of Engineering and Technology"
    );
    const mijar = getCuratedAreaColleges("Moodbidri", "Mijar");
    expect(mijar.areaCenter).toEqual({ latitude: 13.0236, longitude: 74.9676 });
    expect(mijar.campuses.map((c) => c.name)).toContain("Mangalore Institute of Technology and Engineering");
  });
});
