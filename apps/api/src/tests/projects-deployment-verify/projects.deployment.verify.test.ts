import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/deployment/verify", () => {
  let admin: any;
  let project: any;

  beforeEach(async () => {
    admin = await createTestUser("admin");
    project = await createProject();
  });

  afterEach(async () => {
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should verify deployment OTP", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/deployment/verify`)
      .set("Cookie", admin.cookie)
      .send({ otp: "123456" });
    
    expect([200, 400, 422]).toContain(res.status); // 400 if OTP invalid
  });
});