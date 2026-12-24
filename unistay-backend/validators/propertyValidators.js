const Joi = require("joi");

const sharingItem = Joi.object({
  sharing: Joi.number().integer().min(1).max(10).required(),
  rent: Joi.number().min(1).max(1000000).required(),
});

const sharingList = Joi.array().items(sharingItem).min(1).max(10).unique("sharing");

// Multipart form data sends sharingOptions as a JSON string, and Joi does not parse that on its own.
const sharingOptionsField = Joi.any().custom((value, helpers) => {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      return helpers.message("sharingOptions must be valid JSON");
    }
  }
  const { error, value: clean } = sharingList.validate(list);
  if (error) return helpers.message(`sharingOptions: ${error.message}`);
  return clean;
});

const createPropertySchema = Joi.object({
  title: Joi.string().trim().min(5).max(120).required(),
  description: Joi.string().trim().min(20).max(2000).required(),
  address: Joi.string().trim().min(5).max(300).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  latitude: Joi.number().min(-90).max(90).required(),
  rent: Joi.any().strip(), // derived from sharingOptions in the controller
  sharingOptions: sharingOptionsField.required(),
  roomType: Joi.string().valid("single", "shared", "flat").required(),
  occupancy: Joi.number().integer().min(1).required(),
  genderPreference: Joi.string().valid("male", "female", "any").default("any"),
  amenities: Joi.array().items(Joi.string().trim().max(40)).single().default([]),
  messAvailable: Joi.boolean().default(false),
  deposit: Joi.number().min(0).default(0),
  messCharge: Joi.number().min(0).default(0),
  semesterFrom: Joi.string().trim().max(20).allow(""),
  semesterTo: Joi.string().trim().max(20).allow(""),
});

// No defaults here: an update must only change the fields that were sent.
const updatePropertySchema = Joi.object({
  title: Joi.string().trim().min(5).max(120),
  description: Joi.string().trim().min(20).max(2000),
  address: Joi.string().trim().min(5).max(300),
  longitude: Joi.number().min(-180).max(180),
  latitude: Joi.number().min(-90).max(90),
  rent: Joi.any().strip(),
  sharingOptions: sharingOptionsField,
  roomType: Joi.string().valid("single", "shared", "flat"),
  occupancy: Joi.number().integer().min(1),
  genderPreference: Joi.string().valid("male", "female", "any"),
  amenities: Joi.array().items(Joi.string().trim().max(40)).single(),
  messAvailable: Joi.boolean(),
  deposit: Joi.number().min(0),
  messCharge: Joi.number().min(0),
  semesterFrom: Joi.string().trim().max(20).allow(""),
  semesterTo: Joi.string().trim().max(20).allow(""),
  removeImageIds: Joi.array().items(Joi.string().trim().max(200)).single(),
}).and("longitude", "latitude");

const nearbyQuerySchema = Joi.object({
  longitude: Joi.number().min(-180).max(180).required(),
  latitude: Joi.number().min(-90).max(90).required(),
  maxDistanceKm: Joi.number().min(0).max(100).default(10),
  q: Joi.string().trim().max(60).allow(""),
  minRent: Joi.number().min(0),
  maxRent: Joi.number().min(0),
  roomType: Joi.string().valid("single", "shared", "flat"),
  genderPreference: Joi.string().valid("male", "female", "any"),
  messAvailable: Joi.boolean(),
  semester: Joi.string().valid("jan-jun", "jul-dec"),
  sort: Joi.string().valid("nearest", "rent_asc", "rent_desc", "newest").default("nearest"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(60).default(24),
});

const browseQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(12),
  q: Joi.string().trim().max(60),
  minRent: Joi.number().min(0),
  maxRent: Joi.number().min(0),
  roomType: Joi.string().valid("single", "shared", "flat"),
  genderPreference: Joi.string().valid("male", "female", "any"),
  messAvailable: Joi.boolean(),
  semester: Joi.string().valid("jan-jun", "jul-dec"),
  sort: Joi.string().valid("newest", "rent_asc", "rent_desc").default("newest"),
});

module.exports = {
  createPropertySchema,
  updatePropertySchema,
  nearbyQuerySchema,
  browseQuerySchema,
};