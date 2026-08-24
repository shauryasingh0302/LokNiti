import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("POST /api/marketplace/partners", () => {
  let adminCookie: string;

  beforeEach(async () => {
    const adminUser = await createTestUser("admin");
    adminCookie = adminUser.cookie;
  });

  afterEach(async () => {
    await db.industryPartner.deleteMany();
    await db.user.deleteMany();
  });

  it("should require authentication", async () => {
    const res = await request(app).post("/api/marketplace/partners").send({});
    expect(res.status).toBe(401);
  });

  it("should validate request body", async () => {
    const res = await request(app)
      .post("/api/marketplace/partners")
      .set("Cookie", adminCookie)
      .send({});
    expect(res.status).toBe(422); // Validation error
  });

  it("should create a partner successfully", async () => {
    const res = await request(app)
      .post("/api/marketplace/partners")
      .set("Cookie", adminCookie)
      .send({ name: "New Partner", sector: "Tech", capabilities: ["AI"] });
    
    expect([200, 201]).toContain(res.status); // Check controller output
  });
});
