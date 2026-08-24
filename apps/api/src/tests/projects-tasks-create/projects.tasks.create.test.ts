import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/tasks", () => {
  let faculty: any;
  let project: any;

  beforeEach(async () => {
    faculty = await createTestUser("faculty");
    project = await createProject({ facultyId: faculty.user.id });
  });

  afterEach(async () => {
    await db.projectTask.deleteMany?.();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should create a project task", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/tasks`)
      .set("Cookie", faculty.cookie)
      .send({ title: "New Task" });
    
    expect(res.status).toBe(201);
  });
});