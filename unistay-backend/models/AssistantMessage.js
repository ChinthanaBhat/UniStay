const mongoose = require("mongoose");

const assistantMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    mode: { type: String, enum: ["search", "chat"], default: "chat" },
    text: { type: String, required: true, trim: true },
    filters: { type: mongoose.Schema.Types.Mixed, default: {} },
    place: { type: mongoose.Schema.Types.Mixed, default: null },
    properties: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

assistantMessageSchema.index({ user: 1, createdAt: 1 });

module.exports = mongoose.model("AssistantMessage", assistantMessageSchema);

