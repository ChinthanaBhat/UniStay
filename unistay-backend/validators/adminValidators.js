const Joi = require("joi");

const listingStatusSchema = Joi.object({
  status: Joi.string().valid("active", "rejected").required(),
  rejectionReason: Joi.string().trim().max(500).allow(""),
});

const hostVerificationSchema = Joi.object({
  verificationStatus: Joi.string().valid("verified", "rejected").required(),
  rejectionReason: Joi.string().trim().max(500).allow(""),
});

const studentApprovalQuerySchema = Joi.object({
  status: Joi.string().valid("pending", "approved", "rejected").default("pending"),
});

const studentApprovalDecisionSchema = Joi.object({
  decision: Joi.string().valid("approved", "rejected").required(),
  rejectionReason: Joi.string().trim().max(500).allow(""),
});

const adminListQuerySchema = Joi.object({
  status: Joi.string().valid("pending", "active", "rejected").default("pending"),
});

const hostListQuerySchema = Joi.object({
  verificationStatus: Joi.string().valid("pending", "verified", "rejected").default("pending"),
});

const userListQuerySchema = Joi.object({
  role: Joi.string().valid("student", "host", "admin", "").default(""),
  search: Joi.string().trim().max(80).allow("").default(""),
});

const userStatusSchema = Joi.object({
  isActive: Joi.boolean().required(),
});

const createCampusSchema = Joi.object({
  name: Joi.string().trim().min(3).max(120).required(),
  shortNames: Joi.array().items(Joi.string().trim().max(40)).default([]),
  area: Joi.string().trim().min(2).max(80).required(),
  city: Joi.string().trim().min(2).max(80).default("Bengaluru"),
  district: Joi.string().trim().max(80).allow("").default(""),
  state: Joi.string().trim().max(80).allow("").default(""),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
});

module.exports = {
  listingStatusSchema,
  hostVerificationSchema,
  studentApprovalQuerySchema,
  studentApprovalDecisionSchema,
  adminListQuerySchema,
  hostListQuerySchema,
  userListQuerySchema,
  userStatusSchema,
  createCampusSchema,
};