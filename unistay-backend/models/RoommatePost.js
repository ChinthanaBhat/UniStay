const mongoose = require("mongoose");

const roommatePostSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    college: { type: String, required: true, trim: true, maxlength: 120 },
    budget: { type: Number, required: true, min: 0 },
    genderPreference: { type: String, enum: ["male", "female", "any"], default: "any" },
    messPreference: { type: String, enum: ["required", "optional", "none"], default: "optional" },
    sleepHabit: { type: String, enum: ["early-riser", "night-owl", "flexible"], default: "flexible" },
    studyHabit: { type: String, enum: ["quiet", "group", "flexible"], default: "flexible" },
    moveInDate: { type: String, trim: true, maxlength: 40, default: "" },
    notes: { type: String, trim: true, maxlength: 600, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

roommatePostSchema.index({ isActive: 1, createdAt: -1 });

module.exports = mongoose.model("RoommatePost", roommatePostSchema);

