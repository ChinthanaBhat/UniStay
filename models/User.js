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
    // Students: true automatically if the email domain matches an allowed institution.
    // Hosts: false until an admin manually verifies their uploaded ID.
    isVerified: { type: Boolean, default: false },
    preferences: { type: preferenceSchema, default: () => ({}) },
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
