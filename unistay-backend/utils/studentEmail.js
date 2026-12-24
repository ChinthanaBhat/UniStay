// A student email counts as "college email" when its domain is an academic domain
// (.edu, .ac.in, .edu.in, .ac.uk ...) or is listed in ALLOWED_STUDENT_EMAIL_DOMAINS.
// Anything else (gmail.com, outlook.com ...) needs admin approval with a college ID photo.
const ACADEMIC_DOMAIN = /(^|\.)(edu|ac)(\.[a-z]{2})?$/;

function isCollegeEmail(email, env = process.env) {
  const domain = String(email || "").split("@")[1]?.trim().toLowerCase();
  if (!domain) return false;
  const extra = (env.ALLOWED_STUDENT_EMAIL_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  return ACADEMIC_DOMAIN.test(domain) || extra.includes(domain);
}

module.exports = { isCollegeEmail };