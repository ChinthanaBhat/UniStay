const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

// True when the token was issued before the user last changed or reset their password.
function tokenPredatesPasswordChange(decoded, user) {
  if (!user.passwordChangedAt || !decoded.iat) return false;
  return decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000);
}

// Accounts that have not been cleared yet (email link not opened, or ID not approved) can never use a session.
const LOCKED_STATUSES = ["email_pending", "pending", "rejected"];

// Reads the JWT from an httpOnly cookie (never localStorage) and attaches req.user.
const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401);
    throw new Error("Not authenticated");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("Invalid or expired session");
  }

  req.user = await User.findById(decoded.id).select("-password");
  if (!req.user) {
    res.status(401);
    throw new Error("User no longer exists");
  }
  if (req.user.isActive === false) {
    res.status(403);
    throw new Error("Your account has been deactivated");
  }
  if (LOCKED_STATUSES.includes(req.user.approvalStatus)) {
    res.status(403);
    throw new Error("Your account is waiting for admin approval");
  }
  if (tokenPredatesPasswordChange(decoded, req.user)) {
    res.status(401);
    throw new Error("Password was changed. Please log in again");
  }
  next();
});

// Attaches req.user when a valid cookie is present; leaves req.user null for guests.
const optionalProtect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    req.user =
      user &&
      user.isActive !== false &&
      !LOCKED_STATUSES.includes(user.approvalStatus) &&
      !tokenPredatesPasswordChange(decoded, user)
        ? user
        : null;
  } catch {
    req.user = null;
  }
  next();
});

// Usage: authorize("host", "admin")
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403);
      throw new Error("You do not have permission to perform this action");
    }
    next();
  };
}

module.exports = { protect, optionalProtect, authorize };