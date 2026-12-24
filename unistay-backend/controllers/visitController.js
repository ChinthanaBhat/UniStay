const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Visit = require("../models/Visit");
const Property = require("../models/Property");
const HostProfile = require("../models/HostProfile");
const { notifyUser } = require("../utils/notify");

const HOUR = 60 * 60 * 1000;

function fmt(date) {
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

async function getHostProfileOr403(req, res) {
  const host = await HostProfile.findOne({ user: req.user._id }).select("_id user");
  if (!host) {
    res.status(403);
    throw new Error("Only registered hosts can manage visit requests");
  }
  return host;
}

async function loadVisit(req, res, filter) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error("Invalid visit ID");
  }
  const visit = await Visit.findOne({ _id: req.params.id, ...filter }).populate({
    path: "property",
    select: "title",
  });
  if (!visit) {
    res.status(404);
    throw new Error("Visit request not found");
  }
  return visit;
}

// POST /api/visits  (verified students)
const createVisit = asyncHandler(async (req, res) => {
  const { propertyId, slots, note } = req.body;

  if (!req.user.isVerified) {
    res.status(403);
    throw new Error("Verify your college email to request a visit");
  }

  const property = await Property.findOne({ _id: propertyId, status: "active" }).select("host title");
  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  const times = slots.map((s) => new Date(s).getTime());
  const now = Date.now();
  if (times.some((t) => t < now + HOUR || t > now + 30 * 24 * HOUR)) {
    res.status(400);
    throw new Error("Pick times between 1 hour and 30 days from now");
  }
  if (new Set(times).size !== times.length) {
    res.status(400);
    throw new Error("Each time slot must be different");
  }

  const pending = await Visit.exists({ property: property._id, student: req.user._id, status: "pending" });
  if (pending) {
    res.status(409);
    throw new Error("You already have a pending visit request for this listing");
  }

  const visit = await Visit.create({
    property: property._id,
    student: req.user._id,
    host: property.host,
    slots: times.map((t) => new Date(t)),
    note,
  });

  const host = await HostProfile.findById(property.host).select("user");
  if (host) {
    notifyUser(
      host.user,
      "New visit request on UniStay",
      `${req.user.name} asked to visit "${property.title}". Proposed times (IST):\n${times.map((t) => `- ${fmt(t)}`).join("\n")}\n\nConfirm one of them or decline from your Visits page.`,
      "/visits"
    );
  }

  res.status(201).json({ success: true, visit });
});

// GET /api/visits/mine  (student)
const getMyVisits = asyncHandler(async (req, res) => {
  const visits = await Visit.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "property", select: "title address images status" })
    .lean();
  res.json({ success: true, count: visits.length, visits });
});

// GET /api/visits/host  (host)
const getHostVisits = asyncHandler(async (req, res) => {
  const host = await getHostProfileOr403(req, res);
  const visits = await Visit.find({ host: host._id })
    .sort({ createdAt: -1 })
    .populate({ path: "property", select: "title address" })
    .populate({ path: "student", select: "name email" })
    .lean();
  res.json({ success: true, count: visits.length, visits });
});

// PATCH /api/visits/:id/confirm  (host picks one of the proposed slots)
const confirmVisit = asyncHandler(async (req, res) => {
  const host = await getHostProfileOr403(req, res);
  const visit = await loadVisit(req, res, { host: host._id });

  if (visit.status !== "pending") {
    res.status(409);
    throw new Error("This request has already been handled");
  }

  const chosen = new Date(req.body.slot).getTime();
  if (!visit.slots.some((s) => s.getTime() === chosen)) {
    res.status(400);
    throw new Error("Choose one of the times the student proposed");
  }
  if (chosen < Date.now()) {
    res.status(400);
    throw new Error("That time has already passed");
  }

  visit.status = "confirmed";
  visit.confirmedSlot = new Date(chosen);
  visit.hostNote = req.body.hostNote || "";
  await visit.save();

  notifyUser(
    visit.student,
    "Your visit is confirmed",
    `The host confirmed your visit to "${visit.property?.title}" on ${fmt(chosen)} (IST).${visit.hostNote ? `\n\nNote from host: ${visit.hostNote}` : ""}`,
    "/visits"
  );

  res.json({ success: true, visit });
});

// PATCH /api/visits/:id/decline  (host)
const declineVisit = asyncHandler(async (req, res) => {
  const host = await getHostProfileOr403(req, res);
  const visit = await loadVisit(req, res, { host: host._id });

  if (visit.status !== "pending") {
    res.status(409);
    throw new Error("This request has already been handled");
  }

  visit.status = "declined";
  visit.hostNote = req.body.hostNote || "";
  await visit.save();

  notifyUser(
    visit.student,
    "Visit request update",
    `The host could not accept your visit request for "${visit.property?.title}".${visit.hostNote ? `\n\nNote from host: ${visit.hostNote}` : ""}\n\nYou can propose other times.`,
    "/visits"
  );

  res.json({ success: true, visit });
});

// PATCH /api/visits/:id/cancel  (student, pending or confirmed)
const cancelVisit = asyncHandler(async (req, res) => {
  const visit = await loadVisit(req, res, { student: req.user._id });

  if (!["pending", "confirmed"].includes(visit.status)) {
    res.status(409);
    throw new Error("This visit can no longer be cancelled");
  }

  visit.status = "cancelled";
  await visit.save();

  const host = await HostProfile.findById(visit.host).select("user");
  if (host) {
    notifyUser(
      host.user,
      "A visit was cancelled",
      `${req.user.name} cancelled the visit request for "${visit.property?.title}".`,
      "/visits"
    );
  }

  res.json({ success: true, visit });
});

module.exports = { createVisit, getMyVisits, getHostVisits, confirmVisit, declineVisit, cancelVisit };