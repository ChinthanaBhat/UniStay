const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
  { url: String, publicId: String },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    host: { type: mongoose.Schema.Types.ObjectId, ref: "HostProfile", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    address: { type: String, required: true },
    // GeoJSON Point: coordinates are [longitude, latitude], not [lat, lng]
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    rent: { type: Number, required: true, min: 0 },
    roomType: { type: String, enum: ["single", "shared", "flat"], required: true },
    occupancy: { type: Number, required: true, min: 1 },
    genderPreference: { type: String, enum: ["male", "female", "any"], default: "any" },
    amenities: { type: [String], default: [] },
    messAvailable: { type: Boolean, default: false },
    images: { type: [imageSchema], default: [] },
    semesterAvailability: {
      from: { type: String }, // e.g. "2026-07"
      to: { type: String },   // e.g. "2026-12"
    },
    status: {
      type: String,
      enum: ["pending", "active", "rejected"],
      default: "pending", // admin moderation gate before a listing is publicly visible
    },
  },
  { timestamps: true }
);

// Geospatial index: powers "properties near this campus" queries efficiently.
propertySchema.index({ location: "2dsphere" });
// Supports the common filter combination (status + price range) without a full scan.
propertySchema.index({ status: 1, rent: 1 });

module.exports = mongoose.model("Property", propertySchema);
