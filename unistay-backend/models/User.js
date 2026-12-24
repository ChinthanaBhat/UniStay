const mongoose = require("mongoose");
const bcrypt = require("bcryptjs"); //password hashing

const preferenceSchema = new mongoose.Schema(
  {
    budgetMin: { type: Number, default: 0 },
    budgetMax: { type: Number, default: 0 },
    roomType: { type: String, enum: ["single", "shared", "flat"], default: "single" },
    genderPreference: { type: String, enum: ["male", "female", "any"], default: "any" },
    messRequired: { type: Boolean, default: false },
    lifestyle: { type: [String], default: [] }, // e.g. ["early-riser", "quiet-study"]
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["student", "host", "admin"], required: true },
    // Students: true once they open the verification link sent to their institutional email.
    // Hosts: false until an admin manually verifies their uploaded ID.
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    // Students with a personal (non-college) email must be approved by an admin using a college ID photo.
    // "not_required" for everyone else, including every account created before this feature.
    approvalStatus: {
      type: String,
      enum: ["not_required", "email_pending", "pending", "approved", "rejected"],
      default: "not_required",
    },
    approvalRejectionReason: { type: String, trim: true, maxlength: 500, default: "" },
    studentIdPublicId: { type: String, select: false }, // deleted from Cloudinary once an admin decides
    emailNotifications: { type: Boolean, default: true },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Property" }],
    preferences: { type: preferenceSchema, default: () => ({}) },
    passwordChangedAt: { type: Date }, // tokens issued before this are rejected
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    emailVerifyToken: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) { //password hashing
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) { //login checking of password
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);