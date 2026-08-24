import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app";

describe("GET /api/health", () => {
  it("should return a 200 status and success message for the happy path", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Hello World!");
  });

  it("should return correct headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});
