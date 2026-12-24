const express = require("express");
const {
  createVisit,
  getMyVisits,
  getHostVisits,
  confirmVisit,
  declineVisit,
  cancelVisit,
} = require("../controllers/visitController");
const validate = require("../middleware/validate");
const { protect, authorize } = require("../middleware/auth");
const { createVisitSchema, confirmVisitSchema, declineVisitSchema } = require("../validators/visitValidators");

const router = express.Router();

router.post("/", protect, authorize("student"), validate(createVisitSchema), createVisit);
router.get("/mine", protect, authorize("student"), getMyVisits);
router.get("/host", protect, authorize("host"), getHostVisits);
router.patch("/:id/confirm", protect, authorize("host"), validate(confirmVisitSchema), confirmVisit);
router.patch("/:id/decline", protect, authorize("host"), validate(declineVisitSchema), declineVisit);
router.patch("/:id/cancel", protect, authorize("student"), cancelVisit);

module.exports = router;