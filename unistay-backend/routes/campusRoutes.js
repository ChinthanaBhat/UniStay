const express = require("express");
const Joi = require("joi");
const {
  listStates,
  listDistricts,
  listCities,
  listAreas,
  listCampuses,
} = require("../controllers/campusController");
const validate = require("../middleware/validate");

const router = express.Router();

const districtsSchema = Joi.object({
  state: Joi.string().trim().max(80).allow(""),
});
const citiesSchema = Joi.object({
  state: Joi.string().trim().max(80).allow(""),
  district: Joi.string().trim().max(80).allow(""),
});
const areasSchema = Joi.object({
  state: Joi.string().trim().max(80).allow(""),
  district: Joi.string().trim().max(80).allow(""),
  city: Joi.string().trim().max(80).allow(""),
});
const listSchema = Joi.object({
  state: Joi.string().trim().max(80).allow(""),
  district: Joi.string().trim().max(80).allow(""),
  city: Joi.string().trim().max(80).allow(""),
  area: Joi.string().trim().max(80).allow(""),
});

router.get("/states", listStates);
router.get("/districts", validate(districtsSchema, "query"), listDistricts);
router.get("/cities", validate(citiesSchema, "query"), listCities);
router.get("/areas", validate(areasSchema, "query"), listAreas);
router.get("/", validate(listSchema, "query"), listCampuses);

module.exports = router;
