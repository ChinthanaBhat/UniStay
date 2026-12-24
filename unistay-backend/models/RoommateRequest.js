const mongoose = require("mongoose");

const roommateRequestSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "RoommatePost", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, minlength: 5, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },
  },
  { timestamps: true }
);

roommateRequestSchema.index({ post: 1, sender: 1 }, { unique: true });
roommateRequestSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model("RoommateRequest", roommateRequestSchema);

