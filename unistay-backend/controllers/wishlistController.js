const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const User = require("../models/User");
const Property = require("../models/Property");

// GET /api/wishlist
const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate({
      path: "wishlist",
      match: { status: "active" },
      populate: { path: "host", select: "verificationStatus" },
    })
    .lean();

  const properties = (user?.wishlist || []).filter(Boolean);
  res.json({ success: true, count: properties.length, properties });
});

// POST /api/wishlist/:propertyId
const addToWishlist = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    res.status(400);
    throw new Error("Invalid listing ID");
  }

  const property = await Property.findOne({ _id: propertyId, status: "active" }).select("_id");
  if (!property) {
    res.status(404);
    throw new Error("Listing not found");
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $addToSet: { wishlist: property._id } },
    { new: true }
  ).select("wishlist");

  res.status(201).json({ success: true, wishlist: user.wishlist });
});

// DELETE /api/wishlist/:propertyId
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    res.status(400);
    throw new Error("Invalid listing ID");
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { wishlist: propertyId } },
    { new: true }
  ).select("wishlist");

  res.json({ success: true, wishlist: user.wishlist });
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist };

