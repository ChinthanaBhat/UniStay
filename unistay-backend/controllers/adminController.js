const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const User = require("../models/User");

// GET /api/admin/listings?status=pending
const listProperties = asyncHandler(async (req, res) => {
  const properties = await Property.find({ status: req.query.status })
    .sort({ createdAt: -1 })
    .populate({ path: "host", select: "verificationStatus user" })
    .lean();
  res.json({ success: true, count: properties.length, properties });
});

// PATCH /api/admin/listings/:id/status   body: { status: "active" | "rejected" }
const setPropertyStatus = asyncHandler(async (req, res) => {
  const property = await Property.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  );
  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }
  res.json({ success: true, property });
});

// GET /api/admin/hosts?verificationStatus=pending
const listHosts = asyncHandler(async (req, res) => {
  const hosts = await HostProfile.find({ verificationStatus: req.query.verificationStatus })
    .sort({ createdAt: -1 })
    .populate({ path: "user", select: "name email" })
    .lean();
  res.json({ success: true, count: hosts.length, hosts });
});

// PATCH /api/admin/hosts/:id/verify   body: { verificationStatus: "verified" | "rejected" }
const setHostVerification = asyncHandler(async (req, res) => {
  const host = await HostProfile.findByIdAndUpdate(
    req.params.id,
    { verificationStatus: req.body.verificationStatus },
    { new: true, runValidators: true }
  );
  if (!host) {
    res.status(404);
    throw new Error("Host not found");
  }
  await User.findByIdAndUpdate(host.user, {
    isVerified: req.body.verificationStatus === "verified",
  });
  res.json({ success: true, host });
});

module.exports = { listProperties, setPropertyStatus, listHosts, setHostVerification };