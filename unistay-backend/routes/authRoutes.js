const express = require("express");
const {
  register,
  login,
  logout,
  getMe,
  updatePreferences,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  updateNotifications,
} = require("../controllers/authController");
const validate = require("../middleware/validate");
const {
  registerSchema,
  loginSchema,
  updatePreferencesSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  notificationsSchema,
} = require("../validators/authValidators");
const { authLimiter } = require("../middleware/rateLimiter");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

// Multipart is used only by students registering with a non-college email (field "studentId").
router.post("/register", authLimiter, upload.single("studentId"), validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/verify-email", authLimiter, validate(verifyEmailSchema), verifyEmail);
router.post("/resend-verification", authLimiter, protect, resendVerification);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.patch("/preferences", protect, validate(updatePreferencesSchema), updatePreferences);
router.patch("/notifications", protect, validate(notificationsSchema), updateNotifications);
router.patch("/password", protect, validate(changePasswordSchema), changePassword);

module.exports = router;