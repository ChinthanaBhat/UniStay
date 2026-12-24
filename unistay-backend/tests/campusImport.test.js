const { creditCost, pickArea, featureToCampus, prepareForInsert } = require("../utils/campusImport");

const feature = (props, coords = [77.57, 12.95]) => ({ properties: props, geometry: { coordinates: coords } });

describe("campus import helpers", () => {
  test("credit cost follows Geoapify pricing", () => {
    expect(creditCost(10)).toBe(1);
    expect(creditCost(20)).toBe(1);
    expect(creditCost(21)).toBe(3);
    expect(creditCost(500)).toBe(26);
  });

  test("area comes from suburb, then district, and never equals the city", () => {
    expect(pickArea({ suburb: "Jayanagar", district: "South" }, "Bengaluru")).toBe("Jayanagar");
    expect(pickArea({ district: "Koramangala" }, "Bengaluru")).toBe("Koramangala");
    expect(pickArea({ suburb: "Bengaluru", district: "Whitefield" }, "Bengaluru")).toBe("Whitefield");
    expect(pickArea({}, "Bengaluru")).toBe("Other areas");
  });

  test("turns a Geoapify place into a campus and skips schools and unnamed places", () => {
    const c = featureToCampus(feature({ name: "  BMS College of Engineering ", suburb: "Basavanagudi", lat: 12.941, lon: 77.565 }), "Bengaluru");
    expect(c).toMatchObject({ name: "BMS College of Engineering", area: "Basavanagudi", city: "Bengaluru", latitude: 12.941, longitude: 77.565, source: "import" });
    expect(featureToCampus(feature({ name: "St Mary's Public School" }), "Bengaluru")).toBeNull();
    expect(featureToCampus(feature({ name: "Delhi School of Economics" }), "Delhi")).not.toBeNull();
    expect(featureToCampus(feature({}), "Bengaluru")).toBeNull();
  });

  test("skips repeats and gives same-named colleges in different places unique names", () => {
    const existing = [{ name: "St. Xavier's College", city: "Mumbai", latitude: 18.94, longitude: 72.83 }];
    const make = (name, area, city, latitude, longitude) => ({ name, shortNames: [], area, city, latitude, longitude, source: "import" });
    const candidates = [
      make("St. Xavier's College", "Fort", "Mumbai", 18.9402, 72.8301), // repeat of the one we already have
      make("St. Xavier's College", "Park Street", "Kolkata", 22.55, 88.35), // same name, another city
      make("Govt College", "A", "Mysuru", 12.3, 76.6),
      make("Govt College", "B", "Mysuru", 12.4, 76.7), // same name, same city, different place
    ];
    const { toInsert, skipped } = prepareForInsert(existing, candidates);
    expect(skipped).toBe(1);
    expect(toInsert.map((d) => d.name)).toEqual([
      "St. Xavier's College (Park Street)",
      "Govt College",
      "Govt College (B)",
    ]);
    expect(new Set(toInsert.map((d) => d.name)).size).toBe(toInsert.length);
  });
});