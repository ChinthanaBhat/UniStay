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
    // Lowest rent across sharingOptions. Derived by the controller so filters, sorting and scoring keep using one number.
    rent: { type: Number, required: true, min: 0 },
    // Rent per sharing type, e.g. [{ sharing: 1, rent: 10000 }, { sharing: 2, rent: 15000 }]
    sharingOptions: {
      type: [
        new mongoose.Schema(
          {
            sharing: { type: Number, required: true, min: 1, max: 10 },
            rent: { type: Number, required: true, min: 1 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    roomType: { type: String, enum: ["single", "shared", "flat"], required: true },
    occupancy: { type: Number, required: true, min: 1 },
    genderPreference: { type: String, enum: ["male", "female", "any"], default: "any" },
    amenities: { type: [String], default: [] },
    messAvailable: { type: Boolean, default: false },
    deposit: { type: Number, default: 0, min: 0 }, // one-time refundable deposit, optional
    messCharge: { type: Number, default: 0, min: 0 }, // monthly mess fee, optional
    views: { type: Number, default: 0 }, // listing page views, shown in host analytics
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
    rejectionReason: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

// Geospatial index: powers "properties near this campus" queries efficiently.
propertySchema.index({ location: "2dsphere" });
// Supports the common filter combination (status + price range) without a full scan.
propertySchema.index({ status: 1, rent: 1 });

module.exports = mongoose.model("Property", propertySchema);