const express = require("express");
const {
  listProperties,
  setPropertyStatus,
  listHosts,
  setHostVerification,
} = require("../controllers/adminController");
const validate = require("../middleware/validate");
const {
  listingStatusSchema,
  hostVerificationSchema,
  adminListQuerySchema,
  hostListQuerySchema,
} = require("../validators/adminValidators");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Every admin route requires a logged-in admin.
router.use(protect, authorize("admin"));

router.get("/listings", validate(adminListQuerySchema, "query"), listProperties);
router.patch("/listings/:id/status", validate(listingStatusSchema), setPropertyStatus);
router.get("/hosts", validate(hostListQuerySchema, "query"), listHosts);
router.patch("/hosts/:id/verify", validate(hostVerificationSchema), setHostVerification);

module.exports = router;