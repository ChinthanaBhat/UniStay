const User = require("../models/User");
const { sendEmail, clientUrl } = require("./email");

// Sends an email to a user unless they switched notifications off.
// Never throws and is meant to be called without await, so a mail problem can never break a request.
async function notifyUser(userId, subject, body, path = "") {
  try {
    const user = await User.findById(userId).select("name email emailNotifications isActive");
    if (!user || user.isActive === false || user.emailNotifications === false) return false;
    const link = path ? `\n\nOpen UniStay: ${clientUrl(path)}` : "";
    return await sendEmail({
      to: user.email,
      subject,
      text: `Hi ${user.name},\n\n${body}${link}\n\nYou can turn these emails off in Account settings.`,
    });
  } catch (err) {
    console.warn("Notification error:", err.message);
    return false;
  }
}

module.exports = { notifyUser };