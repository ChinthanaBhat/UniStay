const Joi = require("joi");

const createReportSchema = Joi.object({
  reason: Joi.string().trim().min(10).max(500).required(),
});

const resolveReportSchema = Joi.object({
  status: Joi.string().valid("open", "resolved").required(),
});

module.exports = { createReportSchema, resolveReportSchema };

