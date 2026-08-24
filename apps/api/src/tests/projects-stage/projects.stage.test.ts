import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("PATCH /api/projects/:projectId/stage", () => {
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

  it("should update the project stage successfully when authorized", async () => {
    const res = await request(app)
      .patch(`/api/projects/${project.id}/stage`)
      .set("Cookie", admin.cookie)
      .send({ stage: "design" });
    
    expect(res.status).toBe(200);
  });
});