const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const HostProfile = require("../models/HostProfile");
const setAuthCookie = require("../utils/generateToken");

function isAllowedStudentDomain(email) {
  const allowed = (process.env.ALLOWED_STUDENT_EMAIL_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const domain = email.split("@")[1]?.toLowerCase();
  return allowed.length === 0 || allowed.includes(domain);
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, contactPhone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409);
    throw new Error("An account with this email already exists");
  }

  let isVerified = false;
  if (role === "student") {
    if (!isAllowedStudentDomain(email)) {
      res.status(400);
      throw new Error("Please register with your institutional email address");
    }
    isVerified = true; // domain match is sufficient verification for students
  }

  const user = await User.create({ name, email, password, role, isVerified });

  if (role === "host") {
    // verificationStatus starts "pending" until the host uploads an ID and an admin approves it
    await HostProfile.create({ user: user._id, contactPhone });
  }

  setAuthCookie(res, user._id);
  res.status(201).json({
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  setAuthCookie(res, user._id);
  res.json({
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token");
  res.json({ success: true, message: "Logged out" });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = { register, login, logout, getMe };
