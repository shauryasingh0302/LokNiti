import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("GET /api/marketplace/partners", () => {
  let userCookie: string;

  beforeEach(async () => {
    const testUser = await createTestUser();
    userCookie = testUser.cookie;

    await db.industryPartner.create({
      data: { name: "Partner 1", sector: "NGO" },
    });
  });

  afterEach(async () => {
    await db.industryPartner.deleteMany();
    await db.user.deleteMany();
  });

  it("should list marketplace partners", async () => {
    const res = await request(app)
      .get("/api/marketplace/partners")
      .set("Cookie", userCookie);
    
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
