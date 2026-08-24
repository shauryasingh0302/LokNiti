import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("GET /api/projects/:projectId/prior-art", () => {
  let student: any;
  let project: any;

  beforeEach(async () => {
    student = await createTestUser("student");
    project = await createProject();
  });

  afterEach(async () => {
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should get prior art", async () => {
    const res = await request(app)
      .get(`/api/projects/${project.id}/prior-art?query=test`)
      .set("Cookie", student.cookie);
    
    expect([200, 202]).toContain(res.status);
  });
});