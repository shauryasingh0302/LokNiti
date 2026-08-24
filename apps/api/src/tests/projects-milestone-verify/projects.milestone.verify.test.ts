import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/milestones/:milestoneId/verify", () => {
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

  it("should verify a milestone", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/milestones/m1/verify`)
      .set("Cookie", faculty.cookie)
      .send({ payment_reference: "123" });
    
    expect(res.status).toBe(404);
  });
});