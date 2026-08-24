import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("GET /api/projects/:projectId/workspace", () => {
  let faculty: any;
  let project: any;

  beforeEach(async () => {
    faculty = await createTestUser("faculty");
    project = await createProject({ facultyId: faculty.user.id });
  });

  afterEach(async () => {
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should get the project workspace", async () => {
    const res = await request(app)
      .get(`/api/projects/${project.id}/workspace`)
      .set("Cookie", faculty.cookie);
    
    expect(res.status).toBe(200);
  });
});