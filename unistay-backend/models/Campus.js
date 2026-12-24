const mongoose = require("mongoose");

const campusSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    shortNames: [{ type: String, trim: true }],
    area: { type: String, required: true, trim: true },
    city: { type: String, default: "Bengaluru", trim: true },
    district: { type: String, default: "", trim: true },
    state: { type: String, default: "", trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    // "manual" = added by hand or by the seed script, "import" = loaded by npm run import-campuses
    source: { type: String, enum: ["manual", "import"], default: "manual" },
  },
  { timestamps: true }
);

campusSchema.index({ state: 1, district: 1, city: 1, area: 1 });
campusSchema.index({ city: 1, area: 1 });

module.exports = mongoose.model("Campus", campusSchema);