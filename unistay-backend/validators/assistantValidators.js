const Joi = require("joi");

const assistantQuerySchema = Joi.object({
  message: Joi.string().trim().min(2).max(500).required(),
});

module.exports = { assistantQuerySchema };
