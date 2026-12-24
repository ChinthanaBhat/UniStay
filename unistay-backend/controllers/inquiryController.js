const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Inquiry = require("../models/Inquiry");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const { notifyUser } = require("../utils/notify");

// POST /api/inquiries  (student or admin)
const createInquiry = asyncHandler(async (req, res) => {
  const { propertyId, moveInDate, message } = req.body;

  const property = await Property.findOne({ _id: propertyId, status: "active" }).select("host title");
  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  const existingPending = await Inquiry.findOne({
    property: property._id,
    student: req.user._id,
    status: "pending",
  }).select("_id");
  if (existingPending) {
    res.status(409);
    throw new Error("You already have a pending inquiry for this listing");
  }

  const inquiry = await Inquiry.create({
    property: property._id,
    student: req.user._id,
    host: property.host,
    moveInDate: moveInDate || "",
    message,
  });

  const host = await HostProfile.findByIdAndUpdate(
    property.host,
    { $inc: { totalInquiries: 1 } },
    { new: true }
  ).select("user");
  if (host) {
    notifyUser(
      host.user,
      "New inquiry on UniStay",
      `${req.user.name} sent an inquiry about "${property.title}".`,
      "/host/inquiries"
    );
  }

  res.status(201).json({ success: true, inquiry });
});

// GET /api/inquiries/mine  (student or admin)
const getMyInquiries = asyncHandler(async (req, res) => {
  const inquiries = await Inquiry.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "property", select: "title address rent images status" })
    .populate({ path: "host", select: "verificationStatus responseRate" })
    .lean();

  res.json({ success: true, count: inquiries.length, inquiries });
});

// PATCH /api/inquiries/mine/seen  (student or admin)
const markMyInquiriesSeen = asyncHandler(async (req, res) => {
  await Inquiry.updateMany(
    { student: req.user._id, status: { $in: ["responded", "closed"] } },
    { $set: { studentSeenAt: new Date() } },
    { timestamps: false }
  );
  res.json({ success: true });
});

// GET /api/inquiries/host  (host only)
const getHostInbox = asyncHandler(async (req, res) => {
  const hostProfile = await HostProfile.findOne({ user: req.user._id }).select("_id");
  if (!hostProfile) {
    res.status(403);
    throw new Error("Only registered hosts can view inquiries");
  }

  const inquiries = await Inquiry.find({ host: hostProfile._id })
    .sort({ createdAt: -1 })
    .populate({ path: "property", select: "title address rent" })
    .populate({ path: "student", select: "name email" })
    .lean();

  res.json({ success: true, count: inquiries.length, inquiries });
});

// PATCH /api/inquiries/:id/reply  (host only)
const replyToInquiry = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error("Invalid inquiry ID");
  }

  const hostProfile = await HostProfile.findOne({ user: req.user._id });
  if (!hostProfile) {
    res.status(403);
    throw new Error("Only registered hosts can reply to inquiries");
  }

  const inquiry = await Inquiry.findOne({ _id: req.params.id, host: hostProfile._id });
  if (!inquiry) {
    res.status(404);
    throw new Error("Inquiry not found");
  }

  const wasPending = inquiry.status === "pending";
  inquiry.status = req.body.status;
  if (req.body.hostReply !== undefined) {
    inquiry.hostReply = req.body.hostReply;
  }
  inquiry.respondedAt = new Date();
  await inquiry.save();

  if (wasPending) {
    const [totalInquiries, respondedInquiries] = await Promise.all([
      Inquiry.countDocuments({ host: hostProfile._id }),
      Inquiry.countDocuments({ host: hostProfile._id, status: { $ne: "pending" } }),
    ]);
    const responseRate =
      totalInquiries > 0 ? Math.round((respondedInquiries / totalInquiries) * 100) : 0;

    await HostProfile.findByIdAndUpdate(hostProfile._id, {
      totalInquiries,
      respondedInquiries,
      responseRate,
    });
  }

  const property = await Property.findById(inquiry.property).select("title");
  notifyUser(
    inquiry.student,
    "The host replied to your inquiry",
    `The host ${inquiry.status === "closed" ? "closed" : "replied to"} your inquiry about "${property?.title || "a listing"}".`,
    "/inquiries"
  );

  res.json({ success: true, inquiry });
});

module.exports = { createInquiry, getMyInquiries, markMyInquiriesSeen, getHostInbox, replyToInquiry };