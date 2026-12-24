const Joi = require("joi");

const createReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().trim().min(10).max(1000).required(),
});

module.exports = { createReviewSchema };

