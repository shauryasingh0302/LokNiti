import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/credits", () => {
  let user: any;
  let project: any;

  beforeEach(async () => {
    user = await createTestUser("faculty");
    project = await createProject({ facultyId: user.user.id });
  });

  afterEach(async () => {
    
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should create credit mapping", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/credits`)
      .set("Cookie", user.cookie)
      .send({ student_name: "John", credits: 4, learning_hours: 40 });
    
    expect(res.status).toBe(201);
  });
});