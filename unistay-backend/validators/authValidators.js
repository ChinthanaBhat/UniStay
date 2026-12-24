const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(72).required(),
  role: Joi.string().valid("student", "host").required(), // admin accounts are never self-registered
  contactPhone: Joi.string().trim().max(20).when("role", {
    is: "host",
    then: Joi.string().trim().pattern(/^\+?[0-9][0-9 -]{7,18}$/).required().messages({
      "string.pattern.base": "Enter a valid contact phone number",
    }),
    otherwise: Joi.forbidden(),
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
  remember: Joi.boolean().default(false), // "Keep me signed in"
});

const updatePreferencesSchema = Joi.object({
  budgetMin: Joi.number().min(0).default(0),
  budgetMax: Joi.number().min(0).default(0),
  roomType: Joi.string().valid("single", "shared", "flat").default("single"),
  genderPreference: Joi.string().valid("male", "female", "any").default("any"),
  messRequired: Joi.boolean().default(false),
  lifestyle: Joi.array().items(Joi.string().trim().max(40)).default([]),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(72).required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().trim().min(20).max(200).required(),
  newPassword: Joi.string().min(8).max(72).required(),
});

const notificationsSchema = Joi.object({
  emailNotifications: Joi.boolean().required(),
});

const verifyEmailSchema = Joi.object({
  token: Joi.string().trim().min(20).max(200).required(),
});

module.exports = {
  notificationsSchema,
  verifyEmailSchema,
  registerSchema,
  loginSchema,
  updatePreferencesSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};