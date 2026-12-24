const {
  listingStatusSchema,
  hostVerificationSchema,
  adminListQuerySchema,
  userStatusSchema,
} = require("../validators/adminValidators");
const { nearbyQuerySchema } = require("../validators/propertyValidators");
const { createReviewSchema } = require("../validators/reviewValidators");
const { createRoommatePostSchema } = require("../validators/roommateValidators");
const { createInquirySchema } = require("../validators/inquiryValidators");

describe("Joi validators", () => {
  test("admin query defaults status to pending", () => {
    const { value, error } = adminListQuerySchema.validate({});
    expect(error).toBeUndefined();
    expect(value.status).toBe("pending");
  });

  test("listingStatusSchema accepts active or rejected with optional reason", () => {
    expect(
      listingStatusSchema.validate({ status: "rejected", rejectionReason: "Blurry photos" }).error
    ).toBeUndefined();
    expect(listingStatusSchema.validate({ status: "pending" }).error).toBeDefined();
  });

  test("hostVerificationSchema and userStatusSchema validate cleanly", () => {
    expect(hostVerificationSchema.validate({ verificationStatus: "verified" }).error).toBeUndefined();
    expect(userStatusSchema.validate({ isActive: false }).error).toBeUndefined();
  });

  test("nearbyQuerySchema validates semester slot values", () => {
    const ok = nearbyQuerySchema.validate({
      latitude: 12.95,
      longitude: 77.57,
      semester: "jul-dec",
    });
    expect(ok.error).toBeUndefined();

    const bad = nearbyQuerySchema.validate({
      latitude: 12.95,
      longitude: 77.57,
      semester: "fall",
    });
    expect(bad.error).toBeDefined();
  });

  test("review, roommate, and inquiry schemas enforce required constraints", () => {
    expect(
      createReviewSchema.validate({ rating: 5, comment: "Clean rooms and helpful warden." }).error
    ).toBeUndefined();
    expect(
      createReviewSchema.validate({ rating: 6, comment: "Clean rooms and helpful warden." }).error
    ).toBeDefined();

    expect(
      createRoommatePostSchema.validate({
        title: "Need roommate near BIT",
        location: "Basavanagudi",
        college: "BIT Bangalore",
        budget: 9000,
      }).error
    ).toBeUndefined();

    expect(
      createInquirySchema.validate({
        propertyId: "6b181bef7bf1530482538d37",
        message: "Is a single room available from July?",
      }).error
    ).toBeUndefined();
  });

  test("validates preferences, password change, listing reports, and nearby search/sort", () => {
    const {
      updatePreferencesSchema,
      changePasswordSchema,
    } = require("../validators/authValidators");
    const {
      createReportSchema,
      resolveReportSchema,
    } = require("../validators/reportValidators");

    expect(
      updatePreferencesSchema.validate({
        budgetMin: 6000,
        budgetMax: 12000,
        roomType: "single",
        genderPreference: "any",
        messRequired: true,
        lifestyle: ["quiet", "early-bird"],
      }).error
    ).toBeUndefined();

    expect(
      changePasswordSchema.validate({
        currentPassword: "oldPassword123",
        newPassword: "newPassword456",
      }).error
    ).toBeUndefined();

    expect(
      createReportSchema.validate({
        reason: "Rent listed does not match electricity charges.",
      }).error
    ).toBeUndefined();

    expect(
      resolveReportSchema.validate({
        status: "resolved",
      }).error
    ).toBeUndefined();

    expect(
      nearbyQuerySchema.validate({
        latitude: 12.95,
        longitude: 77.57,
        maxDistanceKm: 5,
        q: "Basavanagudi",
        sort: "rent_asc",
      }).error
    ).toBeUndefined();

    expect(
      nearbyQuerySchema.validate({
        latitude: 12.95,
        longitude: 77.57,
        sort: "invalid_sort",
      }).error
    ).toBeDefined();

    const {
      forgotPasswordSchema,
      resetPasswordSchema,
    } = require("../validators/authValidators");

    expect(
      forgotPasswordSchema.validate({ email: "student@bit-bangalore.edu.in" }).error
    ).toBeUndefined();

    expect(
      resetPasswordSchema.validate({
        token: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4",
        newPassword: "updatedPassword123",
      }).error
    ).toBeUndefined();

    const { updatePropertySchema } = require("../validators/propertyValidators");
    expect(
      updatePropertySchema.validate({
        rent: 9500,
        removeImageIds: ["unistay/properties/abc123"],
      }).error
    ).toBeUndefined();
  });
});

describe("email normalisation", () => {
  const { loginSchema } = require("../validators/authValidators");
  test("login lowercases and trims the email", () => {
    const { value } = loginSchema.validate({ email: "  Student@BIT-Bangalore.edu.in ", password: "x" });
    expect(value.email).toBe("student@bit-bangalore.edu.in");
  });
});

describe("visit validators", () => {
  const { createVisitSchema } = require("../validators/visitValidators");
  const id = "a".repeat(24);
  test("accepts 1 to 3 ISO slots", () => {
    const { error } = createVisitSchema.validate({ propertyId: id, slots: ["2030-01-01T10:00:00.000Z"] });
    expect(error).toBeUndefined();
  });
  test("rejects zero slots, four slots and bad dates", () => {
    expect(createVisitSchema.validate({ propertyId: id, slots: [] }).error).toBeDefined();
    const four = Array.from({ length: 4 }, (_, i) => `2030-01-0${i + 1}T10:00:00.000Z`);
    expect(createVisitSchema.validate({ propertyId: id, slots: four }).error).toBeDefined();
    expect(createVisitSchema.validate({ propertyId: id, slots: ["not a date"] }).error).toBeDefined();
  });
});

describe("keep me signed in", () => {
  const { loginSchema } = require("../validators/authValidators");
  test("remember defaults to false and accepts true", () => {
    expect(loginSchema.validate({ email: "a@b.co", password: "x" }).value.remember).toBe(false);
    expect(loginSchema.validate({ email: "a@b.co", password: "x", remember: true }).value.remember).toBe(true);
  });
});