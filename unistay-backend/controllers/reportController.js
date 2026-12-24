const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Report = require("../models/Report");
const Property = require("../models/Property");

// POST /api/listings/:propertyId/report  (student or admin)
const createReport = asyncHandler(async (req, res) => {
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

  const existing = await Report.findOne({
    property: property._id,
    reporter: req.user._id,
  }).select("_id");
  if (existing) {
    res.status(409);
    throw new Error("You have already reported this listing");
  }

  const report = await Report.create({
    property: property._id,
    reporter: req.user._id,
    reason: req.body.reason,
  });

  res.status(201).json({ success: true, report });
});

module.exports = { createReport };

