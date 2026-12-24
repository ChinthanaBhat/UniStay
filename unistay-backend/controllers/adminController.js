const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const User = require("../models/User");
const Campus = require("../models/Campus");
const Report = require("../models/Report");
const Inquiry = require("../models/Inquiry");
const Visit = require("../models/Visit");
const { cloudinary, signedImageUrl } = require("../config/cloudinary");
const { sendEmail } = require("../utils/email");

const WEEKS = 8;

// Counts documents created per week (weeks start on Monday, UTC) for the last WEEKS weeks.
async function weeklyCounts(Model, weekStarts) {
  const rows = await Model.aggregate([
    { $match: { createdAt: { $gte: weekStarts[0] } } },
    {
      $group: {
        _id: { $dateTrunc: { date: "$createdAt", unit: "week", startOfWeek: "monday" } },
        count: { $sum: 1 },
      },
    },
  ]);
  const byKey = new Map(rows.map((r) => [r._id.toISOString().slice(0, 10), r.count]));
  return weekStarts.map((d) => byKey.get(d.toISOString().slice(0, 10)) || 0);
}

function lastWeekStarts() {
  const now = new Date();
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return Array.from({ length: WEEKS }, (_, i) => {
    const d = new Date(monday);
    d.setUTCDate(d.getUTCDate() - 7 * (WEEKS - 1 - i));
    return d;
  });
}

// GET /api/admin/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalListings,
    activeListings,
    pendingListings,
    rejectedListings,
    totalUsers,
    activeUsers,
    studentsCount,
    hostsCount,
    pendingHosts,
    verifiedHosts,
  ] = await Promise.all([
    Property.countDocuments(),
    Property.countDocuments({ status: "active" }),
    Property.countDocuments({ status: "pending" }),
    Property.countDocuments({ status: "rejected" }),
    User.countDocuments(),
    User.countDocuments({ isActive: { $ne: false } }),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "host" }),
    HostProfile.countDocuments({ verificationStatus: "pending" }),
    HostProfile.countDocuments({ verificationStatus: "verified" }),
  ]);

  const weekStarts = lastWeekStarts();
  const [signups, listingsPerWeek, inquiriesPerWeek, visitsPerWeek] = await Promise.all([
    weeklyCounts(User, weekStarts),
    weeklyCounts(Property, weekStarts),
    weeklyCounts(Inquiry, weekStarts),
    weeklyCounts(Visit, weekStarts),
  ]);
  const trends = weekStarts.map((d, i) => ({
    weekStart: d.toISOString().slice(0, 10),
    signups: signups[i],
    listings: listingsPerWeek[i],
    inquiries: inquiriesPerWeek[i],
    visits: visitsPerWeek[i],
  }));

  res.json({
    success: true,
    trends,
    analytics: {
      totalListings,
      activeListings,
      pendingListings,
      rejectedListings,
      totalUsers,
      activeUsers,
      studentsCount,
      hostsCount,
      pendingHosts,
      verifiedHosts,
    },
  });
});

// GET /api/admin/listings?status=pending
const listProperties = asyncHandler(async (req, res) => {
  const properties = await Property.find({ status: req.query.status })
    .sort({ createdAt: -1 })
    .populate({ path: "host", select: "verificationStatus user" })
    .lean();
  res.json({ success: true, count: properties.length, properties });
});

// PATCH /api/admin/listings/:id/status   body: { status: "active" | "rejected", rejectionReason? }
const setPropertyStatus = asyncHandler(async (req, res) => {
  const existing = await Property.findById(req.params.id).populate({
    path: "host",
    select: "verificationStatus",
  });
  if (!existing) {
    res.status(404);
    throw new Error("Listing not found");
  }

  if (req.body.status === "active" && existing.host?.verificationStatus !== "verified") {
    res.status(400);
    throw new Error("Cannot approve listing until the host is verified");
  }

  const rejectionReason =
    req.body.status === "rejected" ? req.body.rejectionReason || "" : "";

  existing.status = req.body.status;
  existing.rejectionReason = rejectionReason;
  await existing.save();

  res.json({ success: true, property: existing });
});

// GET /api/admin/hosts?verificationStatus=pending
const listHosts = asyncHandler(async (req, res) => {
  const hosts = await HostProfile.find({ verificationStatus: req.query.verificationStatus })
    .sort({ createdAt: -1 })
    .populate({ path: "user", select: "name email" })
    .lean();
  res.json({ success: true, count: hosts.length, hosts });
});

// PATCH /api/admin/hosts/:id/verify   body: { verificationStatus: "verified" | "rejected", rejectionReason? }
const setHostVerification = asyncHandler(async (req, res) => {
  const rejectionReason =
    req.body.verificationStatus === "rejected" ? req.body.rejectionReason || "" : "";

  const host = await HostProfile.findByIdAndUpdate(
    req.params.id,
    { verificationStatus: req.body.verificationStatus, rejectionReason },
    { new: true, runValidators: true }
  );
  if (!host) {
    res.status(404);
    throw new Error("Host not found");
  }
  await User.findByIdAndUpdate(host.user, {
    isVerified: req.body.verificationStatus === "verified",
  });
  if (req.body.verificationStatus === "rejected") {
    await Property.updateMany(
      { host: host._id, status: "active" },
      { status: "pending", rejectionReason: rejectionReason || "Host verification revoked" }
    );
  }
  res.json({ success: true, host });
});

// GET /api/admin/student-approvals?status=pending
const listStudentApprovals = asyncHandler(async (req, res) => {
  const students = await User.find({ role: "student", approvalStatus: req.query.status })
    .select("+studentIdPublicId name email approvalStatus approvalRejectionReason createdAt")
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    count: students.length,
    students: students.map(({ studentIdPublicId, ...rest }) => ({
      ...rest,
      idImageUrl: studentIdPublicId ? signedImageUrl(studentIdPublicId) : null,
    })),
  });
});

// PATCH /api/admin/student-approvals/:id   body: { decision: "approved" | "rejected", rejectionReason? }
const decideStudentApproval = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student", approvalStatus: "pending" })
    .select("+studentIdPublicId");
  if (!student) {
    res.status(404);
    throw new Error("No pending approval found for this student");
  }

  const approved = req.body.decision === "approved";
  student.approvalStatus = approved ? "approved" : "rejected";
  student.isVerified = approved;
  student.approvalRejectionReason = approved ? "" : req.body.rejectionReason || "";

  // The ID photo is only needed for the decision, so it is deleted right away.
  if (student.studentIdPublicId) {
    await cloudinary.uploader
      .destroy(student.studentIdPublicId, { type: "authenticated", resource_type: "image" })
      .catch(() => null);
    student.studentIdPublicId = undefined;
  }
  await student.save({ validateBeforeSave: false });

  sendEmail({
    to: student.email,
    subject: approved ? "Your UniStay account is approved" : "Your UniStay college ID was not approved",
    text: approved
      ? `Hi ${student.name},\n\nYour college ID was approved. You can now sign in to UniStay.`
      : `Hi ${student.name},\n\nYour college ID could not be approved${student.approvalRejectionReason ? `: ${student.approvalRejectionReason}` : ""}.\nRegister again with the same email and password to upload a clearer ID.`,
  }).catch(() => null);

  res.json({ success: true, student: { _id: student._id, approvalStatus: student.approvalStatus } });
});

// GET /api/admin/users?role=&search=
const listUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
    ];
  }

  const users = await User.find(filter)
    .select("-password")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, count: users.length, users });
});

// PATCH /api/admin/users/:id/status   body: { isActive: boolean }
const setUserStatus = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot deactivate your own admin account");
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (req.body.isActive === false && user.role === "host") {
    const hostProfile = await HostProfile.findOne({ user: user._id }).select("_id");
    if (hostProfile) {
      await Property.updateMany(
        { host: hostProfile._id, status: "active" },
        { status: "rejected", rejectionReason: "Host account deactivated by administrator" }
      );
    }
  }
  res.json({ success: true, user });
});

// GET /api/admin/campuses
const listAdminCampuses = asyncHandler(async (req, res) => {
  const campuses = await Campus.find().sort({ area: 1, name: 1 }).lean();
  res.json({ success: true, count: campuses.length, campuses });
});

// POST /api/admin/campuses
const createCampus = asyncHandler(async (req, res) => {
  const existing = await Campus.findOne({ name: req.body.name }).select("_id");
  if (existing) {
    res.status(409);
    throw new Error("A campus with this name already exists");
  }

  const campus = await Campus.create(req.body);
  res.status(201).json({ success: true, campus });
});

// DELETE /api/admin/campuses/:id
const deleteCampus = asyncHandler(async (req, res) => {
  const campus = await Campus.findByIdAndDelete(req.params.id);
  if (!campus) {
    res.status(404);
    throw new Error("Campus not found");
  }
  res.json({ success: true, message: "Campus removed" });
});

// GET /api/admin/reports
const listReports = asyncHandler(async (req, res) => {
  const reports = await Report.find()
    .sort({ status: 1, createdAt: -1 })
    .limit(100)
    .populate({ path: "property", select: "title address status" })
    .populate({ path: "reporter", select: "name email" })
    .lean();
  res.json({ success: true, count: reports.length, reports });
});

// PATCH /api/admin/reports/:id
const resolveReport = asyncHandler(async (req, res) => {
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  );
  if (!report) {
    res.status(404);
    throw new Error("Report not found");
  }
  res.json({ success: true, report });
});

module.exports = {
  getAnalytics,
  listProperties,
  setPropertyStatus,
  listHosts,
  setHostVerification,
  listStudentApprovals,
  decideStudentApproval,
  listUsers,
  setUserStatus,
  listAdminCampuses,
  createCampus,
  deleteCampus,
  listReports,
  resolveReport,
};