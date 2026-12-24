const { computeTrustScore, computeMatchScore } = require("../utils/scoring");

describe("rule-based scoring", () => {
  test("computeTrustScore rewards verified host, reviews, completeness, and penalizes open reports", () => {
    const clean = computeTrustScore({
      hostVerified: true,
      averageRating: 5,
      reviewCount: 2,
      property: {
        images: [{ url: "https://example.com/a.jpg" }],
        description: "Spacious single room within walking distance of campus gate.",
        amenities: ["Wi-Fi", "RO Water"],
        semesterAvailability: { from: "2027-07", to: "2027-12" },
      },
      hostResponseRate: 100,
      openReports: 0,
    });
    expect(clean.score).toBe(100);

    const flagged = computeTrustScore({
      hostVerified: false,
      averageRating: 2,
      reviewCount: 1,
      property: {},
      hostResponseRate: 0,
      openReports: 2,
    });
    expect(flagged.score).toBeLessThan(20);
    expect(flagged.breakdown.reportPenalty).toBe(10);
  });

  test("computeMatchScore reflects budget, distance, amenities, gender, and mess", () => {
    const strong = computeMatchScore({
      property: {
        rent: 8500,
        distanceKm: 0.6,
        amenities: ["Wi-Fi", "Washing Machine", "RO Water", "CCTV", "Power Backup"],
        roomType: "single",
        genderPreference: "female",
        messAvailable: true,
        semesterAvailability: { from: "2027-07", to: "2027-12" },
      },
      preferences: {
        budgetMin: 6000,
        budgetMax: 10000,
        roomType: "single",
        genderPreference: "female",
        messRequired: true,
      },
    });
    expect(strong.score).toBe(100);
  });
});

