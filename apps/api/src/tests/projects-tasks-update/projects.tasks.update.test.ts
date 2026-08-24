import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("PATCH /api/projects/:projectId/tasks/:taskId", () => {
  let faculty: any;
  let project: any;
  let task: any;

  beforeEach(async () => {
    faculty = await createTestUser("faculty");
    project = await createProject({ facultyId: faculty.user.id });
    task = await db.projectTask.create({
      data: { projectId: project.id, title: "T1", status: "todo",  }
    });
  });

  afterEach(async () => {
    await db.projectTask.deleteMany?.();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should update a project task", async () => {
    const res = await request(app)
      .patch(`/api/projects/${project.id}/tasks/${task.id}`)
      .set("Cookie", faculty.cookie)
      .send({ status: "done" });
    
    expect(res.status).toBe(200);
  });
});