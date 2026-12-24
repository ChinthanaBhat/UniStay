const jwt = require("jsonwebtoken");

function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
}

// Signs a JWT and sets it as an httpOnly cookie so it is never readable by client-side JS (mitigates XSS token theft).
// remember = false (default): a session cookie, removed when the browser is closed (token valid 1 day at most).
// remember = true: a persistent cookie that lasts as long as the token (JWT_EXPIRES_IN, 7 days by default).
function setAuthCookie(res, userId, { remember = false } = {}) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: remember ? process.env.JWT_EXPIRES_IN || "7d" : "1d",
  });

  const options = getAuthCookieOptions();
  if (remember) {
    options.maxAge = Math.max(1000, jwt.decode(token).exp * 1000 - Date.now());
  }
  res.cookie("token", token, options);

  return token;
}

module.exports = setAuthCookie;
module.exports.getAuthCookieOptions = getAuthCookieOptions;