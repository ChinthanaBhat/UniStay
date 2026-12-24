require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const checkEnv = require("./utils/checkEnv");

const PORT = process.env.PORT || 5000;

async function start() {
  const { problems, warnings } = checkEnv();
  warnings.forEach((w) => console.warn(`[config warning] ${w}`));
  if (problems.length > 0) {
    problems.forEach((p) => console.error(`[config error] ${p}`));
    process.exit(1);
  }

  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`UniStay API running on port ${PORT} (${process.env.NODE_ENV || "development"})`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

start();