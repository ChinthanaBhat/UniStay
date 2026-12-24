const nodemailer = require("nodemailer");

let smtpTransport = null;

function smtpConfigured(env = process.env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function getSmtpTransport() {
  if (!smtpTransport) {
    const port = Number(process.env.SMTP_PORT) || 587;
    smtpTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return smtpTransport;
}

function fromAddress() {
  return process.env.EMAIL_FROM || process.env.SMTP_USER || "UniStay <onboarding@resend.dev>";
}

async function sendViaSmtp({ to, subject, text }) {
  await getSmtpTransport().sendMail({ from: fromAddress(), to, subject, text });
  return true;
}

// "UniStay <me@gmail.com>" or "me@gmail.com" -> { name, email }
function parseFrom(value) {
  const m = String(value || "").match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim() || "UniStay", email: m[2].trim() };
  return { name: "UniStay", email: String(value || "").trim() };
}

// Brevo sends over HTTPS (port 443), so it works on hosts that block SMTP ports, such as Render's free plan.
// Needs one verified sender address in Brevo; no domain is required.
async function sendViaBrevo({ to, subject, text }) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: parseFrom(fromAddress()), to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    console.warn(`Brevo email delivery failed with status ${res.status}`);
    return false;
  }
  return true;
}

async function sendViaResend({ to, subject, text }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: fromAddress(), to: [to], subject, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    console.warn(`Resend email delivery failed with status ${res.status}`);
    return false;
  }
  return true;
}

// Returns true when an email was handed to a provider, false otherwise (never throws).
// Order: Brevo -> Resend (HTTPS port 443, reliable on Render free tier) -> SMTP fallback.
async function sendEmail({ to, subject, text }) {
  if (process.env.BREVO_API_KEY && typeof fetch === "function") {
    try {
      if (await sendViaBrevo({ to, subject, text })) return true;
    } catch (err) {
      console.warn("Brevo delivery error:", err.message);
    }
  }
  if (process.env.RESEND_API_KEY && typeof fetch === "function") {
    try {
      if (await sendViaResend({ to, subject, text })) return true;
    } catch (err) {
      console.warn("Resend delivery error:", err.message);
    }
  }
  if (smtpConfigured()) {
    try {
      if (await sendViaSmtp({ to, subject, text })) return true;
    } catch (err) {
      console.warn("SMTP delivery error:", err.message);
    }
  }
  return false;
}

function emailConfigured(env = process.env) {
  return smtpConfigured(env) || Boolean(env.BREVO_API_KEY) || Boolean(env.RESEND_API_KEY);
}

module.exports = { sendEmail, emailConfigured, parseFrom };

// Absolute link into the frontend, for emails.
function clientUrl(path = "") {
  const origin = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
  return `${origin}${path}`;
}

module.exports.clientUrl = clientUrl;