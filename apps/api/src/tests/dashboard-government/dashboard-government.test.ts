import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("GET /api/dashboard/government", () => {
  let govUser: any;
  let citizenUser: any;

  beforeEach(async () => {
    govUser = await createTestUser("government");
    citizenUser = await createTestUser("citizen");
  });

  afterEach(async () => {
    await db.user.deleteMany();
  });

  it("should return 401 if unauthenticated", async () => {
    const res = await request(app).get("/api/dashboard/government");
    expect(res.status).toBe(401);
  });

  it("should return 403 if user is not a government official", async () => {
    const res = await request(app)
      .get("/api/dashboard/government")
      .set("Cookie", citizenUser.cookie);
    expect(res.status).toBe(403);
  });

  it("should return government dashboard stats", async () => {
    const res = await request(app)
      .get("/api/dashboard/government")
      .set("Cookie", govUser.cookie);
    
    expect(res.status).toBe(200);
    // Depending on what controller actually returns, verify it doesn't fail
  });
});
