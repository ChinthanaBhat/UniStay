const express = require("express");
const {
  createProperty,
  browseProperties,
  getMyProperties,
  getProperty,
  updateProperty,
  deleteProperty,
  getNearbyProperties,
} = require("../controllers/listingController");
const {
  getPropertyReviews,
  createReview,
  deleteReview,
} = require("../controllers/reviewController");
const { createReport } = require("../controllers/reportController");
const validate = require("../middleware/validate");
const { createReviewSchema } = require("../validators/reviewValidators");
const { createReportSchema } = require("../validators/reportValidators");
const {
  createPropertySchema,
  updatePropertySchema,
  nearbyQuerySchema,
  browseQuerySchema,
} = require("../validators/propertyValidators");
const { protect, optionalProtect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.get("/nearby", optionalProtect, validate(nearbyQuerySchema, "query"), getNearbyProperties);
router.get("/mine", protect, authorize("host"), getMyProperties);
router.get("/", protect, authorize("student", "admin"), validate(browseQuerySchema, "query"), browseProperties);
router.get("/:propertyId/reviews", optionalProtect, getPropertyReviews);
router.post("/:propertyId/reviews", protect, authorize("student"), validate(createReviewSchema), createReview);
router.delete("/:propertyId/reviews/:reviewId", protect, deleteReview);
router.post("/:propertyId/report", protect, authorize("student", "admin"), validate(createReportSchema), createReport);
router.get("/:id", optionalProtect, getProperty);

router.post(
  "/",
  protect,
  authorize("host"),
  upload.array("images", 8),
  validate(createPropertySchema),
  createProperty
);
router.put(
  "/:id",
  protect,
  authorize("host"),
  upload.array("images", 8),
  validate(updatePropertySchema),
  updateProperty
);
router.delete("/:id", protect, authorize("host"), deleteProperty);

module.exports = router;