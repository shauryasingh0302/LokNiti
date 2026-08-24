import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/deployment/otp", () => {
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

  it("should request deployment OTP", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/deployment/otp`)
      .set("Cookie", admin.cookie);
    
    expect(res.status).toBe(200);
  });
});