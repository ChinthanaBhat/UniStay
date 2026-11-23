const Joi = require("joi");

const listingStatusSchema = Joi.object({
  status: Joi.string().valid("active", "rejected").required(),
});

const hostVerificationSchema = Joi.object({
  verificationStatus: Joi.string().valid("verified", "rejected").required(),
});

const adminListQuerySchema = Joi.object({
  status: Joi.string().valid("pending", "active", "rejected").default("pending"),
});

const hostListQuerySchema = Joi.object({
  verificationStatus: Joi.string().valid("pending", "verified", "rejected").default("pending"),
});

module.exports = {
  listingStatusSchema,
  hostVerificationSchema,
  adminListQuerySchema,
  hostListQuerySchema,
};