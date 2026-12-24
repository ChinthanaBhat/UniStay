const Joi = require("joi");

const createRoommatePostSchema = Joi.object({
  title: Joi.string().trim().min(4).max(120).required(),
  location: Joi.string().trim().min(2).max(120).required(),
  college: Joi.string().trim().min(2).max(120).required(),
  budget: Joi.number().min(0).required(),
  genderPreference: Joi.string().valid("male", "female", "any").default("any"),
  messPreference: Joi.string().valid("required", "optional", "none").default("optional"),
  sleepHabit: Joi.string().valid("early-riser", "night-owl", "flexible").default("flexible"),
  studyHabit: Joi.string().valid("quiet", "group", "flexible").default("flexible"),
  moveInDate: Joi.string().trim().max(40).allow(""),
  notes: Joi.string().trim().max(600).allow(""),
});

const roommateQuerySchema = Joi.object({
  q: Joi.string().trim().max(80).allow(""),
  maxBudget: Joi.number().min(0),
  genderPreference: Joi.string().valid("male", "female", "any", ""),
  messPreference: Joi.string().valid("required", "optional", "none", ""),
  sleepHabit: Joi.string().valid("early-riser", "night-owl", "flexible", ""),
  studyHabit: Joi.string().valid("quiet", "group", "flexible", ""),
});

const connectRequestSchema = Joi.object({
  message: Joi.string().trim().min(5).max(500).required(),
});

const respondRequestSchema = Joi.object({
  status: Joi.string().valid("accepted", "declined").required(),
});

module.exports = {
  createRoommatePostSchema,
  roommateQuerySchema,
  connectRequestSchema,
  respondRequestSchema,
};

