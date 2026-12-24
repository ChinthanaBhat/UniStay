const express = require("express");
const Joi = require("joi");
const rateLimit = require("express-rate-limit");
const { searchPlaces, getNearbyOsmPlaces } = require("../controllers/placeController");
const validate = require("../middleware/validate");
const { optionalProtect } = require("../middleware/auth");

const router = express.Router();

const placesLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many searches. Wait a minute." },
});

const searchSchema = Joi.object({
  q: Joi.string().trim().min(2).max(100).required(),
});

const osmNearbySchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  radiusKm: Joi.number().min(0.5).max(20).default(3),
});

router.get("/search", optionalProtect, placesLimiter, validate(searchSchema, "query"), searchPlaces);
router.get("/nearby-osm", optionalProtect, placesLimiter, validate(osmNearbySchema, "query"), getNearbyOsmPlaces);

module.exports = router;
