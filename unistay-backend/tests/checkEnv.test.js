const checkEnv = require("../utils/checkEnv");

const goodProd = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb://example",
  JWT_SECRET: "x".repeat(40),
  CLIENT_ORIGIN: "https://unistay.vercel.app",
  CLOUDINARY_CLOUD_NAME: "a",
  CLOUDINARY_API_KEY: "b",
  CLOUDINARY_API_SECRET: "c",
  SMTP_HOST: "smtp.gmail.com",
  SMTP_USER: "me@gmail.com",
  SMTP_PASS: "app-password",
  GEMINI_API_KEY: "k",
};

describe("checkEnv", () => {
  test("accepts a complete production configuration", () => {
    expect(checkEnv(goodProd).problems).toEqual([]);
  });

  test("flags a short JWT secret, localhost origin and missing email provider in production", () => {
    const { problems } = checkEnv({
      ...goodProd,
      JWT_SECRET: "short",
      CLIENT_ORIGIN: "http://localhost:5173",
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASS: "",
    });
    expect(problems.length).toBe(3);
  });

  test("only requires database and JWT secret in development", () => {
    const { problems } = checkEnv({ NODE_ENV: "development", MONGODB_URI: "m", JWT_SECRET: "dev" });
    expect(problems).toEqual([]);
  });
});