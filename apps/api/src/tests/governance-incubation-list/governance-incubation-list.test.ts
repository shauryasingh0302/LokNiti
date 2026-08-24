import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("GET /api/governance/incubation", () => {
  let user: any;

  beforeEach(async () => {
    user = await createTestUser("admin");

    await createProject({ stage: "design" });
  });

  afterEach(async () => {
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).get("/api/governance/incubation");
    expect(res.status).toBe(401);
  });

  it("should list projects in incubation successfully", async () => {
    const res = await request(app)
      .get("/api/governance/incubation")
      .set("Cookie", user.cookie);
    
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
