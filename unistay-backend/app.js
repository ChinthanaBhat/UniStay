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

const app = express();

// Secure HTTP headers
app.use(helmet());

// Lock CORS to the actual frontend origin, never "*"
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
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

app.use(notFound);
app.use(errorHandler);

module.exports = app;
