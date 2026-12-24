const express = require("express");
const { getHostProfile, uploadIdDocument, getHostAnalytics } = require("../controllers/hostController");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.use(protect, authorize("host"));

router.get("/profile", getHostProfile);
router.get("/analytics", getHostAnalytics);
router.post("/id-document", upload.single("idDocument"), uploadIdDocument);

module.exports = router;