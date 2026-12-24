const mongoose = require("mongoose");

const visitSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "HostProfile", required: true },
    slots: { type: [Date], validate: [(v) => v.length >= 1 && v.length <= 3, "Provide 1 to 3 time slots"] },
    note: { type: String, trim: true, maxlength: 300, default: "" },
    status: { type: String, enum: ["pending", "confirmed", "declined", "cancelled"], default: "pending" },
    confirmedSlot: { type: Date },
    hostNote: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: true }
);

visitSchema.index({ host: 1, createdAt: -1 });
visitSchema.index({ student: 1, createdAt: -1 });
visitSchema.index({ property: 1, student: 1, status: 1 });

module.exports = mongoose.model("Visit", visitSchema);