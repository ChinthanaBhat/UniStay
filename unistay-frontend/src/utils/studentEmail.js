// Mirrors the backend rule for the form hint only. The server makes the real decision
// (it also knows the ALLOWED_STUDENT_EMAIL_DOMAINS list).
export function looksLikeCollegeEmail(email) {
  const domain = String(email || "").split("@")[1]?.trim().toLowerCase() || "";
  return /(^|\.)(edu|ac)(\.[a-z]{2})?$/.test(domain);
}