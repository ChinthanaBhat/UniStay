const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");

const { apiLimiter } = require("./middleware/rateLimiter");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const listingRoutes = require("./routes/listingRoutes");
const adminRoutes = require("./routes/adminRoutes");
const placeRoutes = require("./routes/placeRoutes");
const campusRoutes = require("./routes/campusRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");
const assistantRoutes = require("./routes/assistantRoutes");
const hostRoutes = require("./routes/hostRoutes");
const roommateRoutes = require("./routes/roommateRoutes");
const visitRoutes = require("./routes/visitRoutes");

const app = express();

// Trust Render / reverse-proxy headers so rate limiting and secure cookies work in production.
app.set("trust proxy", 1);

// Secure HTTP headers
app.use(helmet());

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

// Lock CORS to the actual frontend origin(s), never "*"
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/$/, "");
      if (allowedOrigins.includes(clean)) return cb(null, true);
      return cb(new Error("Origin not allowed by CORS"));
    },
    credentials: true, // required so the httpOnly auth cookie is sent
  })
);

app.use(express.json({ limit: "10kb" })); // small limit: this API does not expect large JSON bodies
app.use(cookieParser());

// Strips any request key starting with "$" or containing "." to block NoSQL injection
app.use(mongoSanitize());

// General rate limit across the whole API; auth routes layer a tighter limit on top
app.use(apiLimiter);

app.get("/api/health", (req, res) => res.json({ success: true, status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/places", placeRoutes);
app.use("/api/campuses", campusRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/host", hostRoutes);
app.use("/api/roommates", roommateRoutes);
app.use("/api/visits", visitRoutes);

app.use(notFound);
app.use(errorHandler);


module.exports = app;