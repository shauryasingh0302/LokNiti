import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/projects/:projectId/messages", () => {
  let user: any;
  let project: any;

  beforeEach(async () => {
    user = await createTestUser("faculty");
    project = await createProject({ facultyId: user.user.id });
  });

  afterEach(async () => {
    await db.projectMessage.deleteMany?.();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should post a message to a project", async () => {
    const res = await request(app)
      .post(`/api/projects/${project.id}/messages`)
      .set("Cookie", user.cookie)
      .send({ body: "Hello world" });
    
    expect(res.status).toBe(201);
  });
});