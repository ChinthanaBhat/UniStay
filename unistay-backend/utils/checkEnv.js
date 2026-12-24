// Fails fast in production when required settings are missing, so a bad deploy
// shows a clear message in the Render logs instead of odd runtime errors later.
const { emailConfigured } = require("./email");

function checkEnv(env = process.env) {
  const problems = [];
  const warnings = [];
  const isProd = env.NODE_ENV === "production";

  if (!env.MONGODB_URI) problems.push("MONGODB_URI is not set");
  if (!env.JWT_SECRET) problems.push("JWT_SECRET is not set");
  else if (isProd && env.JWT_SECRET.length < 32) problems.push("JWT_SECRET must be at least 32 characters in production");

  if (isProd) {
    if (!env.CLIENT_ORIGIN || /localhost/i.test(env.CLIENT_ORIGIN)) {
      problems.push("CLIENT_ORIGIN must be your deployed frontend URL in production");
    }
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      problems.push("Cloudinary settings (CLOUDINARY_*) are not set");
    }
    if (!emailConfigured(env)) {
      problems.push(
        "No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST, SMTP_USER and SMTP_PASS). Students cannot verify their email and password reset will not work without it"
      );
    }
  }
  if (!env.GEMINI_API_KEY) warnings.push("GEMINI_API_KEY is not set, so the AI assistant will not work");

  return { problems, warnings };
}

module.exports = checkEnv;