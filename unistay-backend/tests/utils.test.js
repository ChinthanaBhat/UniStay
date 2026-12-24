const haversineDistanceKm = require("../utils/haversine");
const { normalize, scoreCampus } = require("../utils/fuzzy");
const { getAuthCookieOptions } = require("../utils/generateToken");

describe("getAuthCookieOptions", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  test("uses lax and non-secure outside production", () => {
    process.env.NODE_ENV = "development";
    expect(getAuthCookieOptions()).toMatchObject({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });
  });

  test("uses none and secure in production for cross-site Vercel/Render auth", () => {
    process.env.NODE_ENV = "production";
    expect(getAuthCookieOptions()).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
  });
});

describe("haversineDistanceKm", () => {
  test("returns 0 for identical coordinates", () => {
    expect(haversineDistanceKm([77.5742, 12.9538], [77.5742, 12.9538])).toBe(0);
  });

  test("computes realistic straight-line distance in km", () => {
    const d = haversineDistanceKm([77.5742, 12.9538], [77.5838, 12.9304]);
    expect(d).toBeGreaterThan(2);
    expect(d).toBeLessThan(3.5);
  });
});

describe("fuzzy campus matching", () => {
  const bit = {
    name: "Bangalore Institute of Technology",
    shortNames: ["BIT"],
    area: "Basavanagudi",
  };

  test("matches short name BIT with score 100", () => {
    expect(scoreCampus("bit", bit)).toBe(100);
  });

  test("maps bengaluru synonym to bangalore", () => {
    expect(scoreCampus("bengaluru institute of technology", bit)).toBeGreaterThanOrEqual(80);
  });

  test("normalizes punctuation and extra spaces", () => {
    expect(normalize("  B.I.T - Bangalore! ")).toBe("b i t bangalore");
  });

  test("matches campus names combined with city/area like Alva's Moodbidri", () => {
    const alvas = {
      name: "Alva's Institute of Engineering and Technology",
      shortNames: ["AIET"],
      area: "Mijar",
      city: "Moodbidri",
    };
    expect(scoreCampus("Alva's Institute of Technology Moodbidri", alvas)).toBe(80);
  });
});


describe("email sender parsing", () => {
  const { parseFrom, emailConfigured } = require("../utils/email");
  test("parses a named sender and a bare address", () => {
    expect(parseFrom("UniStay <me@gmail.com>")).toEqual({ name: "UniStay", email: "me@gmail.com" });
    expect(parseFrom("me@gmail.com")).toEqual({ name: "UniStay", email: "me@gmail.com" });
  });
  test("a Brevo key counts as a configured email provider", () => {
    expect(emailConfigured({ BREVO_API_KEY: "x" })).toBe(true);
    expect(emailConfigured({})).toBe(false);
  });
});
