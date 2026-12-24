const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Property = require("../models/Property");
const Inquiry = require("../models/Inquiry");

// A student may review a listing only after the host has actually replied to one of their inquiries.
async function hasHostReply(studentId, propertyId) {
  const found = await Inquiry.exists({
    student: studentId,
    property: propertyId,
    status: { $in: ["responded", "closed"] },
    hostReply: { $ne: "" },
  });
  return Boolean(found);
}

// GET /api/listings/:propertyId/reviews
const getPropertyReviews = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    res.status(400);
    throw new Error("Invalid listing ID");
  }

  const reviews = await Review.find({ property: propertyId })
    .sort({ createdAt: -1 })
    .populate({ path: "student", select: "name isVerified" })
    .lean();

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
      : 0;

  // Tells the frontend whether to show the review form for the current user.
  let canReview = false;
  let reviewHint = "";
  if (req.user?.role === "student") {
    const alreadyReviewed = reviews.some((r) => String(r.student?._id) === String(req.user._id));
    if (alreadyReviewed) {
      reviewHint = "You have already reviewed this listing.";
    } else if (!req.user.isVerified) {
      reviewHint = "Verify your college email to post reviews.";
    } else if (!(await hasHostReply(req.user._id, propertyId))) {
      reviewHint = "Send an inquiry and get a reply from the host to review this listing.";
    } else {
      canReview = true;
    }
  }

  res.json({ success: true, totalReviews, averageRating, reviews, canReview, reviewHint });
});

// POST /api/listings/:propertyId/reviews  (verified students only, one per listing)
const createReview = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    res.status(400);
    throw new Error("Invalid listing ID");
  }

  if (!req.user.isVerified) {
    res.status(403);
    throw new Error("Only verified student accounts can post reviews");
  }

  const property = await Property.findOne({ _id: propertyId, status: "active" }).select("_id");
  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  if (!(await hasHostReply(req.user._id, property._id))) {
    res.status(403);
    throw new Error("You can review a listing after the host has replied to your inquiry");
  }

  const existing = await Review.findOne({ property: property._id, student: req.user._id }).select("_id");
  if (existing) {
    res.status(409);
    throw new Error("You have already reviewed this listing");
  }

  const created = await Review.create({
    property: property._id,
    student: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  const review = await Review.findById(created._id)
    .populate({ path: "student", select: "name isVerified" })
    .lean();

  res.status(201).json({ success: true, review });
});

// DELETE /api/listings/:propertyId/reviews/:reviewId  (review author or admin)
const deleteReview = asyncHandler(async (req, res) => {
  const { propertyId, reviewId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId) || !mongoose.Types.ObjectId.isValid(reviewId)) {
    res.status(400);
    throw new Error("Invalid ID");
  }

  const review = await Review.findOne({ _id: reviewId, property: propertyId });
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  const isOwner = String(review.student) === String(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    res.status(403);
    throw new Error("You do not have permission to delete this review");
  }

  await review.deleteOne();
  res.json({ success: true, message: "Review deleted" });
});

module.exports = { getPropertyReviews, createReview, deleteReview };