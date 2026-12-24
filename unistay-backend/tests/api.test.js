const request = require("supertest");
const app = require("../app");

describe("API health and auth boundaries", () => {
  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, status: "ok" });
  });

  test("protected routes reject unauthenticated requests with 401", async () => {
    const endpoints = [
      ["get", "/api/listings"],
      ["get", "/api/admin/analytics"],
      ["get", "/api/admin/campuses"],
      ["get", "/api/admin/reports"],
      ["get", "/api/roommates"],
      ["get", "/api/wishlist"],
      ["get", "/api/host/profile"],
      ["get", "/api/host/analytics"],
      ["get", "/api/visits/mine"],
      ["get", "/api/visits/host"],
      ["post", "/api/visits"],
      ["patch", "/api/inquiries/mine/seen"],
      ["patch", "/api/auth/notifications"],
      ["patch", "/api/auth/preferences"],
      ["patch", "/api/auth/password"],
      ["post", "/api/assistant/query"],
    ];

    for (const [method, path] of endpoints) {
      const res = await request(app)[method](path);
      expect(res.statusCode).toBe(401);
    }
  });

  test("unknown routes return 404 JSON", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("forgot-password and reset-password reject invalid payloads with 400", async () => {
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "not-an-email" });
    expect(forgotRes.statusCode).toBe(400);

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "short", newPassword: "123" });
    expect(resetRes.statusCode).toBe(400);
  });

  test("verify-email rejects bad tokens and resend-verification needs login", async () => {
    const bad = await request(app).post("/api/auth/verify-email").send({ token: "short" });
    expect(bad.statusCode).toBe(400);

    const resend = await request(app).post("/api/auth/resend-verification");
    expect(resend.statusCode).toBe(401);
  });

  test("logout works without a session so an expired cookie can still be cleared", async () => {
    const res = await request(app).post("/api/auth/logout");
    expect(res.statusCode).toBe(200);
  });

  test("public nearby and places endpoints validate query parameters without requiring auth", async () => {
    const nearbyBad = await request(app).get("/api/listings/nearby");
    expect(nearbyBad.statusCode).toBe(400);

    const placesBad = await request(app).get("/api/places/search?q=a");
    expect(placesBad.statusCode).toBe(400);
  });
});