const dns = require("dns");
const mongoose = require("mongoose");

const PUBLIC_DNS = ["8.8.8.8", "1.1.1.1"];

function usesOnlyLoopbackDns() {
  const servers = dns.getServers();
  return (
    servers.length === 0 ||
    servers.every((s) => s === "127.0.0.1" || s === "::1")
  );
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env and fill it in.");
  }

  mongoose.set("strictQuery", true);

  // Node's c-ares resolver falls back to 127.0.0.1 on some Windows/Wi-Fi adapters,
  // breaking mongodb+srv:// SRV lookups with querySrv ECONNREFUSED.
  if (uri.startsWith("mongodb+srv://") && usesOnlyLoopbackDns()) {
    dns.setServers(PUBLIC_DNS);
  }

  let conn;
  try {
    conn = await mongoose.connect(uri, { maxPoolSize: 10 });
  } catch (err) {
    const isSrvDnsError =
      uri.startsWith("mongodb+srv://") &&
      /querySrv|ECONNREFUSED|ETIMEOUT|ESERVFAIL|ENOTFOUND/i.test(
        `${err?.code || ""} ${err?.message || ""}`
      );
    if (!isSrvDnsError) throw err;
    dns.setServers(PUBLIC_DNS);
    conn = await mongoose.connect(uri, { maxPoolSize: 10 });
  }

  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

module.exports = connectDB;
