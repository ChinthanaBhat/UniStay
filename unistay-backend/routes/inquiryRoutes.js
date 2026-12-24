const express = require("express");
const {
  createInquiry,
  getMyInquiries,
  markMyInquiriesSeen,
  getHostInbox,
  replyToInquiry,
} = require("../controllers/inquiryController");
const validate = require("../middleware/validate");
const { createInquirySchema, replyInquirySchema } = require("../validators/inquiryValidators");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, authorize("student", "admin"), validate(createInquirySchema), createInquiry);
router.get("/mine", protect, authorize("student", "admin"), getMyInquiries);
router.patch("/mine/seen", protect, authorize("student", "admin"), markMyInquiriesSeen);
router.get("/host", protect, authorize("host"), getHostInbox);
router.patch("/:id/reply", protect, authorize("host"), validate(replyInquirySchema), replyToInquiry);

module.exports = router;

