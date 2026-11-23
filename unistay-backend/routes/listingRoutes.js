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
const validate = require("../middleware/validate");
const {
  createPropertySchema,
  updatePropertySchema,
  nearbyQuerySchema,
  browseQuerySchema,
} = require("../validators/propertyValidators");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

// Fixed paths must come before "/:id", or Express treats "nearby" and "mine" as ids.
router.get("/nearby", validate(nearbyQuerySchema, "query"), getNearbyProperties);
router.get("/mine", protect, authorize("host"), getMyProperties);
router.get("/", validate(browseQuerySchema, "query"), browseProperties);
router.get("/:id", getProperty);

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