const haversineDistanceKm = require("./haversine");

/**
 * Pure explainable Trust Score (0 to 100):
 * 30% host verification + 30% normalized review average + 25% listing completeness
 * + 15% host response rate - 10% open reports penalty.
 */
function computeTrustScore({
  hostVerified = false,
  averageRating = 0,
  reviewCount = 0,
  property = {},
  hostResponseRate = 0,
  openReports = 0,
}) {
  const verificationScore = hostVerified ? 30 : 0;
  const reviewScore = reviewCount > 0 ? Math.min(30, (averageRating / 5) * 30) : 0;

  let completenessChecks = 0;
  if (property.images?.length > 0) completenessChecks += 1;
  if (property.description && property.description.length >= 40) completenessChecks += 1;
  if (property.amenities?.length > 0) completenessChecks += 1;
  if (property.semesterAvailability?.from && property.semesterAvailability?.to) {
    completenessChecks += 1;
  }
  const completenessScore = (completenessChecks / 4) * 25;

  const responseScore = (Math.min(100, Math.max(0, hostResponseRate)) / 100) * 15;
  const reportPenalty = Math.min(10, openReports * 5);

  const score = Math.round(
    Math.max(0, Math.min(100, verificationScore + reviewScore + completenessScore + responseScore - reportPenalty))
  );

  return {
    score,
    breakdown: {
      verification: Math.round(verificationScore),
      reviews: Math.round(reviewScore),
      completeness: Math.round(completenessScore),
      responseRate: Math.round(responseScore),
      reportPenalty: Math.round(reportPenalty),
    },
  };
}

/**
 * Pure explainable Match Score (0 to 100) against student preferences and campus coordinates:
 * budget 25 + campus distance 20 + amenities 15 + room type 10 + gender 10 + mess 10 + lifestyle/semester 10.
 */
function computeMatchScore({ property = {}, preferences = {}, campusCoords = null }) {
  let budget = 15;
  const minB = Number(preferences.budgetMin) || 0;
  const maxB = Number(preferences.budgetMax) || 0;
  if (maxB > 0) {
    if (property.rent >= minB && property.rent <= maxB) budget = 25;
    else if (property.rent <= maxB * 1.15) budget = 15;
    else budget = 5;
  }

  let distance = 10;
  let distKm = typeof property.distanceKm === "number" ? property.distanceKm : null;
  if (distKm === null && campusCoords && property.location?.coordinates?.length === 2) {
    distKm = haversineDistanceKm(campusCoords, property.location.coordinates);
  }
  if (distKm !== null) {
    if (distKm <= 1) distance = 20;
    else if (distKm <= 3) distance = 15;
    else if (distKm <= 6) distance = 10;
    else distance = 4;
  }

  const amenityCount = property.amenities?.length || 0;
  const amenities = Math.min(15, amenityCount * 3);

  const roomType =
    !preferences.roomType || property.roomType === preferences.roomType ? 10 : 4;

  const gender =
    !preferences.genderPreference ||
    preferences.genderPreference === "any" ||
    property.genderPreference === "any" ||
    property.genderPreference === preferences.genderPreference
      ? 10
      : 0;

  const mess = !preferences.messRequired || property.messAvailable ? 10 : 0;

  const hasSemester = Boolean(
    property.semesterAvailability?.from && property.semesterAvailability?.to
  );
  const lifestyle = hasSemester ? 10 : 5;

  const total = Math.round(
    budget + distance + amenities + roomType + gender + mess + lifestyle
  );

  return {
    score: Math.min(100, Math.max(0, total)),
    breakdown: { budget, distance, amenities, roomType, gender, mess, lifestyle },
  };
}

module.exports = { computeTrustScore, computeMatchScore };
