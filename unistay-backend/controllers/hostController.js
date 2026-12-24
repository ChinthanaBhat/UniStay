const asyncHandler = require("express-async-handler");
const HostProfile = require("../models/HostProfile");
const User = require("../models/User");
const Property = require("../models/Property");
const Inquiry = require("../models/Inquiry");
const Visit = require("../models/Visit");
const { cloudinary, uploadBuffer } = require("../config/cloudinary");

// GET /api/host/profile
const getHostProfile = asyncHandler(async (req, res) => {
  const host = await HostProfile.findOne({ user: req.user._id }).lean();
  if (!host) {
    res.status(404);
    throw new Error("Host profile not found");
  }
  res.json({ success: true, host });
});

// POST /api/host/id-document  (multipart/form-data with field "idDocument")
const uploadIdDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("Please select a JPG, PNG, or WebP ID image to upload");
  }

  const host = await HostProfile.findOne({ user: req.user._id });
  if (!host) {
    res.status(404);
    throw new Error("Host profile not found");
  }

  const uploaded = await uploadBuffer(req.file.buffer, "unistay/host-ids");

  if (host.idDocumentPublicId) {
    await cloudinary.uploader.destroy(host.idDocumentPublicId).catch(() => null);
  }

  host.idDocumentUrl = uploaded.url;
  host.idDocumentPublicId = uploaded.publicId;
  host.verificationStatus = "pending";
  host.rejectionReason = "";
  await host.save();

  await User.findByIdAndUpdate(req.user._id, { isVerified: false });

  res.json({ success: true, host });
});

// GET /api/host/analytics
const getHostAnalytics = asyncHandler(async (req, res) => {
  const host = await HostProfile.findOne({ user: req.user._id }).lean();
  if (!host) {
    res.status(404);
    throw new Error("Host profile not found");
  }

  const properties = await Property.find({ host: host._id }).select("title status views rent").lean();
  const ids = properties.map((p) => p._id);

  const [inquiryAgg, visitAgg, saveAgg] = await Promise.all([
    Inquiry.aggregate([
      { $match: { property: { $in: ids } } },
      {
        $group: {
          _id: "$property",
          total: { $sum: 1 },
          responded: { $sum: { $cond: [{ $ne: ["$status", "pending"] }, 1, 0] } },
          avgMs: {
            $avg: {
              $cond: [
                { $eq: [{ $type: "$respondedAt" }, "date"] },
                { $subtract: ["$respondedAt", "$createdAt"] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Visit.aggregate([
      { $match: { property: { $in: ids } } },
      {
        $group: {
          _id: "$property",
          total: { $sum: 1 },
          confirmed: { $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] } },
        },
      },
    ]),
    User.aggregate([
      { $match: { wishlist: { $in: ids } } },
      { $unwind: "$wishlist" },
      { $match: { wishlist: { $in: ids } } },
      { $group: { _id: "$wishlist", saves: { $sum: 1 } } },
    ]),
  ]);

  const inquiryMap = new Map(inquiryAgg.map((r) => [String(r._id), r]));
  const visitMap = new Map(visitAgg.map((r) => [String(r._id), r]));
  const saveMap = new Map(saveAgg.map((r) => [String(r._id), r.saves]));

  const listings = properties.map((p) => {
    const inq = inquiryMap.get(String(p._id));
    const vis = visitMap.get(String(p._id));
    return {
      _id: p._id,
      title: p.title,
      status: p.status,
      rent: p.rent,
      views: p.views || 0,
      saves: saveMap.get(String(p._id)) || 0,
      inquiries: inq?.total || 0,
      responded: inq?.responded || 0,
      avgResponseHours: inq?.avgMs != null ? Number((inq.avgMs / 3600000).toFixed(1)) : null,
      visitRequests: vis?.total || 0,
      visitsConfirmed: vis?.confirmed || 0,
    };
  });

  const sum = (key) => listings.reduce((n, l) => n + l[key], 0);
  res.json({
    success: true,
    responseRate: host.responseRate || 0,
    totals: {
      listings: listings.length,
      views: sum("views"),
      saves: sum("saves"),
      inquiries: sum("inquiries"),
      visitRequests: sum("visitRequests"),
    },
    listings,
  });
});

module.exports = { getHostProfile, uploadIdDocument, getHostAnalytics };