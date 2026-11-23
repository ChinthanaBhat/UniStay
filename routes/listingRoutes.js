const express = require("express");
const {
  createProperty,
  getProperty,
  getNearbyProperties,
} = require("../controllers/listingController");
const validate = require("../middleware/validate");
const { createPropertySchema, nearbyQuerySchema } = require("../validators/propertyValidators");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.get("/nearby", validate(nearbyQuerySchema, "query"), getNearbyProperties);
router.get("/:id", getProperty);

router.post(
  "/",
  protect,
  authorize("host"),
  upload.array("images", 8),
  validate(createPropertySchema),
  createProperty
);

module.exports = router;
