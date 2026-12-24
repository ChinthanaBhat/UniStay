const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  },
  { timestamps: true }
);

// Each student can post at most one review per listing.
reviewSchema.index({ property: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);

