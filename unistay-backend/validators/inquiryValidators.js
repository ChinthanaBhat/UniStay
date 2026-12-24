const Joi = require("joi");

const createInquirySchema = Joi.object({
  propertyId: Joi.string().hex().length(24).required(),
  moveInDate: Joi.string().trim().max(40).allow(""),
  message: Joi.string().trim().min(10).max(1000).required(),
});

const replyInquirySchema = Joi.object({
  status: Joi.string().valid("responded", "closed").required(),
  hostReply: Joi.string().trim().max(1000).allow(""),
});

module.exports = { createInquirySchema, replyInquirySchema };

