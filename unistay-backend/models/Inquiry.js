const mongoose = require("mongoose");

const inquirySchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "HostProfile", required: true },
    moveInDate: { type: String, trim: true, maxlength: 40, default: "" },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "responded", "closed"],
      default: "pending",
    },
    hostReply: { type: String, trim: true, maxlength: 1000, default: "" },
    respondedAt: { type: Date },
    studentSeenAt: { type: Date },
  },
  { timestamps: true }
);

inquirySchema.index({ host: 1, createdAt: -1 });
inquirySchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model("Inquiry", inquirySchema);

