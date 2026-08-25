import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("PUT /api/governance/projects/:projectId/incubation", () => {
  let adminUser: any;
  let regularUser: any;
  let projectId: string;

  beforeEach(async () => {
    adminUser = await createTestUser("admin");
    regularUser = await createTestUser("citizen");

    const proj = await createProject();
    projectId = proj.id;
  });

  afterEach(async () => {
    await db.incubationPackage.deleteMany?.();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).put(`/api/governance/projects/${projectId}/incubation`);
    expect(res.status).toBe(401);
  });

  it("should return 403 if user is not authorized", async () => {
    const res = await request(app)
      .put(`/api/governance/projects/${projectId}/incubation`)
      .set("Cookie", regularUser.cookie)
      .send({ 
        venture_name: "Test Venture",
        executive_summary: "This is a long enough summary for the venture",
        readiness_level: 5,
        intellectual_property_status: "filed",
        funding_required: 100000
      });
    expect(res.status).toBe(403);
  });

  it("should update project incubation status successfully", async () => {
    const res = await request(app)
      .put(`/api/governance/projects/${projectId}/incubation`)
      .set("Cookie", adminUser.cookie)
      .send({ 
        venture_name: "Test Venture",
        executive_summary: "This is a long enough summary for the venture",
        readiness_level: 5,
        intellectual_property_status: "filed",
        funding_required: 100000
      });
    
    expect(res.status).toBe(200);
    expect(res.body.venture_name).toBe("Test Venture");
  });
});
