const mongoose = require("mongoose");

const hostProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    contactPhone: { type: String, trim: true },
    // Uploaded ID image for one-time manual admin review.
    // The ID number itself is never parsed or stored, only this image reference and the resulting boolean.
    idDocumentUrl: { type: String },
    idDocumentPublicId: { type: String },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: "" },
    responseRate: { type: Number, default: 0, min: 0, max: 100 }, // percentage
    totalInquiries: { type: Number, default: 0 },
    respondedInquiries: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HostProfile", hostProfileSchema);
