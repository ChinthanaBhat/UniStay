const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  getHistory,
  clearHistory,
  queryAssistant,
} = require("../controllers/assistantController");
const validate = require("../middleware/validate");
const { assistantQuerySchema } = require("../validators/assistantValidators");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

const assistantLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many assistant requests. Wait a minute." },
});

router.use(protect, authorize("student", "admin"));

router.get("/history", getHistory);
router.delete("/history", clearHistory);
router.post("/query", assistantLimiter, validate(assistantQuerySchema), queryAssistant);

module.exports = router;
