const { getOsmNearby, cacheKeyFor } = require("../utils/osmNearby");
const { setCached } = require("../utils/cache");

const geoapifyBody = {
  features: [
    {
      properties: { name: "Green Hostel", lat: 12.951, lon: 77.571, place_id: "abc", categories: ["accommodation.hostel"] },
      geometry: { coordinates: [77.571, 12.951] },
    },
  ],
};

let n = 0;
const nextCoords = () => ({ lat: 12.9 + ++n * 0.01, lng: 77.5, radiusKm: 3 });

describe("getOsmNearby keeps working when a service is down", () => {
  const realFetch = global.fetch;
  beforeEach(() => {
    process.env.GEOAPIFY_API_KEY = "test-key";
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    global.fetch = realFetch;
    jest.restoreAllMocks();
  });

  test("uses Geoapify first, then serves the saved copy without calling anything", async () => {
    const q = nextCoords();
    const fetchMock = jest.fn(async () => ({ ok: true, json: async () => geoapifyBody }));
    global.fetch = fetchMock;

    const first = await getOsmNearby(q);
    expect(first.source).toBe("geoapify");
    expect(first.places[0].name).toBe("Green Hostel");
    expect(first.places[0].type).toBe("Hostel");

    const second = await getOsmNearby(q);
    expect(second.source).toBe("cache");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("falls back to Overpass when Geoapify fails", async () => {
    const q = nextCoords();
    global.fetch = jest.fn(async (url) => {
      if (String(url).includes("geoapify")) return { ok: false, status: 429 };
      return {
        ok: true,
        json: async () => ({ elements: [{ type: "node", id: 7, lat: 12.95, lon: 77.57, tags: { name: "Sri PG", tourism: "guest_house" } }] }),
      };
    });
    const result = await getOsmNearby(q);
    expect(result.source).toBe("overpass");
    expect(result.places[0].name).toBe("Sri PG");
  });

  test("serves the last saved copy when every service fails", async () => {
    const q = nextCoords();
    const old = [{ id: "x", name: "Old Saved PG", type: "PG / Paying guest", latitude: 12.95, longitude: 77.57, distanceKm: 1 }];
    await setCached(cacheKeyFor(q.lat, q.lng, q.radiusKm), { fetchedAt: 0, source: "overpass", places: old }, 60000);
    global.fetch = jest.fn(async () => ({ ok: false, status: 504 }));

    const result = await getOsmNearby(q);
    expect(result.stale).toBe(true);
    expect(result.source).toBe("stale");
    expect(result.places[0].name).toBe("Old Saved PG");
  });

  test("returns null only when there is nothing saved and every service fails", async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 504 }));
    expect(await getOsmNearby(nextCoords())).toBeNull();
  });

  test("deduplicates nearby PGs with punctuation differences across providers", async () => {
    const q = nextCoords();
    global.fetch = jest.fn(async (url) => {
      if (String(url).includes("geoapify")) {
        return {
          ok: true,
          json: async () => ({
            features: [
              {
                properties: { name: "Sri Sai Ladies P.G.", lat: 12.9501, lon: 77.5701, categories: ["accommodation.hostel"] },
                geometry: { coordinates: [77.5701, 12.9501] },
              },
              {
                properties: {
                  name: "Sri Sai Ladies PG",
                  lat: 12.9504,
                  lon: 77.5704,
                  formatted: "Basavanagudi, Bengaluru",
                  categories: ["accommodation.hostel"],
                },
                geometry: { coordinates: [77.5704, 12.9504] },
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404 };
    });
    const result = await getOsmNearby(q);
    expect(result.places).toHaveLength(1);
    expect(result.places[0].address).toBe("Basavanagudi, Bengaluru");
  });

  test("falls back to broad accommodation categories when hostel/PG search is empty", async () => {
    const q = nextCoords();
    global.fetch = jest.fn(async (url) => {
      const s = String(url);
      if (s.includes("categories=accommodation.hostel")) {
        return { ok: true, json: async () => ({ features: [] }) };
      }
      if (s.includes("categories=accommodation&")) {
        return {
          ok: true,
          json: async () => ({
            features: [
              {
                properties: {
                  name: "Athmi Hotel",
                  lat: q.lat + 0.005,
                  lon: q.lng + 0.005,
                  categories: ["accommodation", "accommodation.hotel"],
                },
                geometry: { coordinates: [q.lng + 0.005, q.lat + 0.005] },
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const result = await getOsmNearby(q);
    expect(result.places).toHaveLength(1);
    expect(result.places[0].name).toBe("Athmi Hotel");
    expect(result.places[0].type).toBe("Lodge / Hotel");
  });
});