const express = require("express");
const Joi = require("joi");
const { listCities, listAreas, listCampuses } = require("../controllers/campusController");
const validate = require("../middleware/validate");

const router = express.Router();

const areasSchema = Joi.object({ city: Joi.string().trim().max(80).allow("") });
const listSchema = Joi.object({
  city: Joi.string().trim().max(80).allow(""),
  area: Joi.string().trim().max(80).allow(""),
});

router.get("/cities", listCities);
router.get("/areas", validate(areasSchema, "query"), listAreas);
router.get("/", validate(listSchema, "query"), listCampuses);

module.exports = router;
