import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createProject } from "../helpers/fixtures";

describe("GET /api/projects/:projectId", () => {
  let project: any;

  beforeEach(async () => {
    project = await createProject();
  });

  afterEach(async () => {
    await db.project.deleteMany();
  });

  it("should get a single project by ID", async () => {
    const res = await request(app).get(`/api/projects/${project.id}`);
    expect(res.status).toBe(200);
  });
});