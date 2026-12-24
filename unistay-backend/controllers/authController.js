const crypto = require("crypto");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const HostProfile = require("../models/HostProfile");
const setAuthCookie = require("../utils/generateToken");
const { getAuthCookieOptions } = require("../utils/generateToken");
const { sendEmail } = require("../utils/email");
const { uploadBuffer, cloudinary } = require("../config/cloudinary");
const { isCollegeEmail } = require("../utils/studentEmail");

function clientOrigin() {
  return (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
}

// Creates a one-time email verification token (stored hashed, valid 24 hours).
// Returns the raw token that goes into the emailed link.
function issueVerifyToken(user) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  user.emailVerifyToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return rawToken;
}

async function sendVerificationEmail(user, rawToken) {
  const verifyPath = `/verify-email?token=${rawToken}`;
  const sent = await sendEmail({
    to: user.email,
    subject: "Verify your UniStay email",
    text: `Hi ${user.name},\n\nConfirm your college email to activate your UniStay account. You can sign in after you open the link.\n\nOpen this link within 24 hours:\n${clientOrigin()}${verifyPath}\n\nIf you did not create this account, you can ignore this email.`,
  });
  if (!sent && process.env.NODE_ENV !== "production") {
    console.info(`[dev email verification] ${user.email}: ${clientOrigin()}${verifyPath}`);
  }
  return { sent, verifyPath };
}

// Tells the admin(s) that a student with a personal email is waiting for ID approval.
// Goes to ADMIN_APPROVAL_EMAIL (comma-separated) if set, otherwise to every active admin account.
async function notifyAdminsOfStudentId(student) {
  let recipients = (process.env.ADMIN_APPROVAL_EMAIL || "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  if (!recipients.length) {
    const admins = await User.find({ role: "admin", isActive: { $ne: false } }).select("email").lean();
    recipients = admins.map((a) => a.email);
  }
  await Promise.all(
    recipients.map((to) =>
      sendEmail({
        to,
        subject: "UniStay: a student ID is waiting for your approval",
        text: `${student.name} (${student.email}) registered with a non-college email and uploaded a college ID.\n\nReview the ID and approve or reject it here:\n${clientOrigin()}/admin/student-approvals`,
      })
    )
  );
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, contactPhone } = req.body;

  const existing = await User.findOne({ email }).select("+password");
  const needsIdApproval = role === "student" && !isCollegeEmail(email);

  // A student whose ID was rejected can try again with the same email and password.
  const isResubmission =
    needsIdApproval &&
    existing?.role === "student" &&
    existing.approvalStatus === "rejected" &&
    (await existing.comparePassword(password));

  if (existing && !isResubmission) {
    res.status(409);
    throw new Error("An account with this email already exists");
  }

  if (needsIdApproval) {
    if (!req.file) {
      res.status(400);
      throw new Error("Upload a photo of your college ID card to register with a non-college email");
    }
    const uploaded = await uploadBuffer(req.file.buffer, "unistay/student-ids", { type: "authenticated" });

    const student = isResubmission ? existing : new User({ name, email, password, role, isVerified: false });
    student.name = name;
    student.approvalStatus = "pending";
    student.approvalRejectionReason = "";
    student.studentIdPublicId = uploaded.publicId;
    await student.save();
    notifyAdminsOfStudentId(student).catch(() => null);

    // No login cookie: the account stays locked until an admin approves the ID.
    return res.status(201).json({
      success: true,
      pendingApproval: true,
      message: "Your college ID was submitted. You can sign in after an admin approves it.",
    });
  }

  // College-email students start unverified; they prove they own the email via a link.
  // They cannot sign in until they open the link (approvalStatus "email_pending").
  const user = new User({
    name, email, password, role, isVerified: false,
    approvalStatus: role === "student" ? "email_pending" : "not_required",
  });
  const rawVerifyToken = role === "student" ? issueVerifyToken(user) : null;
  await user.save();

  if (role === "host") {
    // verificationStatus starts "pending" until the host uploads an ID and an admin approves it
    await HostProfile.create({ user: user._id, contactPhone });
  }

  const body = {
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
  };

  if (rawVerifyToken) {
    const { sent, verifyPath } = await sendVerificationEmail(user, rawVerifyToken);
    body.verificationEmailSent = sent;
    body.verificationRequired = true;
    if (!sent && process.env.NODE_ENV !== "production") body.devVerifyPath = verifyPath;
    return res.status(201).json(body); // no login cookie until the link is opened
  }

  setAuthCookie(res, user._id);
  res.status(201).json(body);
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password , remember } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }
  if (user.isActive === false) {
    res.status(403);
    throw new Error("Your account has been deactivated");
  }
  // Checked only after the password matches, so this never reveals whether an email is registered.
  if (user.approvalStatus === "pending") {
    res.status(403);
    throw new Error("Your college ID is waiting for admin approval. You can sign in once it is approved.");
  }
  if (user.approvalStatus === "rejected") {
    res.status(403);
    throw new Error(
      `Your college ID was not approved${user.approvalRejectionReason ? `: ${user.approvalRejectionReason}` : ""}. Register again with the same email and password to upload a new ID.`
    );
  }

  if (user.approvalStatus === "email_pending") {
    // Send a fresh link so a student whose first email was lost can still get in.
    const rawToken = issueVerifyToken(user);
    await user.save({ validateBeforeSave: false });
    await sendVerificationEmail(user, rawToken);
    res.status(403);
    throw new Error(`Verify your college email first. We sent a new link to ${user.email}.`);
  }

  setAuthCookie(res, user._id,{remember});
  res.json({
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", getAuthCookieOptions());
  res.json({ success: true, message: "Logged out" });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// PATCH /api/auth/preferences
const updatePreferences = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { preferences: req.body },
    { new: true, runValidators: true }
  ).select("-password");

  res.json({ success: true, user });
});

// PATCH /api/auth/notifications
const updateNotifications = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { emailNotifications: req.body.emailNotifications },
    { new: true }
  ).select("-password");
  res.json({ success: true, user });
});

// PATCH /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  if (!user || !(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();
  setAuthCookie(res, user._id);

  res.json({ success: true, message: "Password updated" });
});

async function sendResetEmail({ to, resetUrl }) {
  return sendEmail({
    to,
    subject: "Reset your UniStay password",
    text: `We received a request to reset your UniStay password.\n\nOpen this link within 15 minutes to choose a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
  });
}

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const genericMessage =
    "If an account with that email exists, password reset instructions have been sent.";

  const user = await User.findOne({ email });
  if (!user || user.isActive === false) {
    return res.json({ success: true, message: genericMessage });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const resetPath = `/reset-password?token=${rawToken}`;
  const resetUrl = `${clientOrigin()}${resetPath}`;

  const emailSent = await sendResetEmail({ to: user.email, resetUrl });
  if (!emailSent && process.env.NODE_ENV !== "production") {
    console.info(`[dev password reset] ${user.email}: ${resetUrl}`);
    return res.json({
      success: true,
      message:
        "Email service is not configured in development mode. Use the link below to reset your password.",
      devResetPath: resetPath,
    });
  }

  if (!emailSent) {
    console.warn("No email provider configured; password reset email could not be delivered.");
  }

  res.json({ success: true, message: genericMessage });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordToken +resetPasswordExpires");

  if (!user) {
    res.status(400);
    throw new Error("Reset link is invalid or has expired");
  }
  if (user.isActive === false) {
    res.status(403);
    throw new Error("Your account has been deactivated");
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: "Your password has been reset. You can now log in.",
  });
});

// POST /api/auth/verify-email
const verifyEmail = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.body.token).digest("hex");

  const user = await User.findOne({
    emailVerifyToken: hashedToken,
    emailVerifyExpires: { $gt: new Date() },
  }).select("+emailVerifyToken +emailVerifyExpires");

  if (!user) {
    res.status(400);
    throw new Error("Verification link is invalid or has expired");
  }

  user.isVerified = true;
  if (user.approvalStatus === "email_pending") user.approvalStatus = "approved";
  user.emailVerifyToken = undefined;
  user.emailVerifyExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: "Your email is verified." });
});

// POST /api/auth/resend-verification  (logged-in students who are not verified yet)
const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") {
    res.status(400);
    throw new Error("Only student accounts need email verification");
  }
  if (req.user.isVerified) {
    return res.json({ success: true, message: "Your email is already verified." });
  }

  const user = await User.findById(req.user._id);
  const rawToken = issueVerifyToken(user);
  await user.save({ validateBeforeSave: false });

  const { sent, verifyPath } = await sendVerificationEmail(user, rawToken);
  const body = {
    success: true,
    message: sent
      ? "Verification email sent. Check your inbox."
      : process.env.NODE_ENV !== "production"
        ? "Email service is not configured in development mode. Use the link below."
        : "We could not send the email right now. Please try again later.",
  };
  if (!sent && process.env.NODE_ENV !== "production") body.devVerifyPath = verifyPath;
  res.json(body);
});

module.exports = {
  updateNotifications,
  verifyEmail,
  resendVerification,
  register,
  login,
  logout,
  getMe,
  updatePreferences,
  changePassword,
  forgotPassword,
  resetPassword,
};