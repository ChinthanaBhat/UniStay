const Joi = require("joi");

const createVisitSchema = Joi.object({
  propertyId: Joi.string().hex().length(24).required(),
  slots: Joi.array().items(Joi.date().iso()).min(1).max(3).required(),
  note: Joi.string().trim().max(300).allow("").default(""),
});

const confirmVisitSchema = Joi.object({
  slot: Joi.date().iso().required(),
  hostNote: Joi.string().trim().max(300).allow("").default(""),
});

const declineVisitSchema = Joi.object({
  hostNote: Joi.string().trim().max(300).allow("").default(""),
});

module.exports = { createVisitSchema, confirmVisitSchema, declineVisitSchema };