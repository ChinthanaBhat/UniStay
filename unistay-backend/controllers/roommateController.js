const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const { notifyUser } = require("../utils/notify");
const RoommatePost = require("../models/RoommatePost");
const RoommateRequest = require("../models/RoommateRequest");

function assertVerifiedStudent(req, res) {
  if (req.user.role === "student" && !req.user.isVerified) {
    res.status(403);
    throw new Error("Only verified student accounts can use this action");
  }
}

// GET /api/roommates
const listPosts = asyncHandler(async (req, res) => {
  const { q, maxBudget, genderPreference, messPreference, sleepHabit, studyHabit } = req.query;
  const filter = { isActive: true };

  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: safe, $options: "i" } },
      { location: { $regex: safe, $options: "i" } },
      { college: { $regex: safe, $options: "i" } },
    ];
  }
  if (maxBudget !== undefined) filter.budget = { $lte: maxBudget };
  if (genderPreference) filter.genderPreference = genderPreference;
  if (messPreference) filter.messPreference = messPreference;
  if (sleepHabit) filter.sleepHabit = sleepHabit;
  if (studyHabit) filter.studyHabit = studyHabit;

  const posts = await RoommatePost.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate({ path: "student", select: "name isVerified" })
    .lean();

  res.json({ success: true, count: posts.length, posts });
});

// POST /api/roommates
const createPost = asyncHandler(async (req, res) => {
  assertVerifiedStudent(req, res);

  const created = await RoommatePost.create({
    student: req.user._id,
    ...req.body,
  });

  const post = await RoommatePost.findById(created._id)
    .populate({ path: "student", select: "name isVerified" })
    .lean();

  res.status(201).json({ success: true, post });
});

// DELETE /api/roommates/:id
const deletePost = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error("Invalid post ID");
  }

  const post = await RoommatePost.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Roommate post not found");
  }

  const isOwner = String(post.student) === String(req.user._id);
  if (!isOwner && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You do not have permission to delete this post");
  }

  await RoommateRequest.deleteMany({ post: post._id });
  await post.deleteOne();
  res.json({ success: true, message: "Roommate post deleted" });
});

// POST /api/roommates/:id/connect
const sendConnectRequest = asyncHandler(async (req, res) => {
  assertVerifiedStudent(req, res);

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error("Invalid post ID");
  }

  const post = await RoommatePost.findOne({ _id: req.params.id, isActive: true });
  if (!post) {
    res.status(404);
    throw new Error("Roommate post not found");
  }

  if (String(post.student) === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot send a connect request to your own post");
  }

  const existing = await RoommateRequest.findOne({
    post: post._id,
    sender: req.user._id,
  }).select("_id");
  if (existing) {
    res.status(409);
    throw new Error("You have already sent a connect request for this post");
  }

  const request = await RoommateRequest.create({
    post: post._id,
    sender: req.user._id,
    recipient: post.student,
    message: req.body.message,
  });

  notifyUser(
    post.student,
    "New roommate connect request",
    `${req.user.name} wants to connect about your roommate post.`,
    "/roommates"
  );

  res.status(201).json({ success: true, request });
});

// GET /api/roommates/requests
const getMyRequests = asyncHandler(async (req, res) => {
  const [incomingRaw, outgoingRaw] = await Promise.all([
    RoommateRequest.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .populate({ path: "post", select: "title location college budget" })
      .populate({ path: "sender", select: "name email isVerified" })
      .lean(),
    RoommateRequest.find({ sender: req.user._id })
      .sort({ createdAt: -1 })
      .populate({ path: "post", select: "title location college budget" })
      .populate({ path: "recipient", select: "name email isVerified" })
      .lean(),
  ]);

  // Share contact email only after the request is accepted.
  const incoming = incomingRaw.map((r) => ({
    ...r,
    sender: r.sender
      ? {
          _id: r.sender._id,
          name: r.sender.name,
          isVerified: r.sender.isVerified,
          ...(r.status === "accepted" ? { email: r.sender.email } : {}),
        }
      : null,
  }));

  const outgoing = outgoingRaw.map((r) => ({
    ...r,
    recipient: r.recipient
      ? {
          _id: r.recipient._id,
          name: r.recipient.name,
          isVerified: r.recipient.isVerified,
          ...(r.status === "accepted" ? { email: r.recipient.email } : {}),
        }
      : null,
  }));

  res.json({ success: true, incoming, outgoing });
});

// PATCH /api/roommates/requests/:requestId
const respondToRequest = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
    res.status(400);
    throw new Error("Invalid request ID");
  }

  const request = await RoommateRequest.findOne({
    _id: req.params.requestId,
    recipient: req.user._id,
  });
  if (!request) {
    res.status(404);
    throw new Error("Connect request not found");
  }

  request.status = req.body.status;
  await request.save();

  notifyUser(
    request.sender,
    "Your roommate request was answered",
    `Your connect request was ${request.status}.`,
    "/roommates"
  );

  res.json({ success: true, request });
});

module.exports = {
  listPosts,
  createPost,
  deletePost,
  sendConnectRequest,
  getMyRequests,
  respondToRequest,
};