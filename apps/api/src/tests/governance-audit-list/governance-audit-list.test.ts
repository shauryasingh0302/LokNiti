import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("GET /api/governance/audit", () => {
  let adminCookie: string;
  let regularCookie: string;

  beforeEach(async () => {
    const adminUser = await createTestUser("admin");
    adminCookie = adminUser.cookie;

    const regularUser = await createTestUser("citizen");
    regularCookie = regularUser.cookie;

    await db.auditEvent.create({
      data: { entityType: "project", entityId: "123", eventType: "created", actorId: adminUser.user.id },
    });
  });

  afterEach(async () => {
    await db.auditEvent.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).get("/api/governance/audit");
    expect(res.status).toBe(401);
  });

  it("should return 403 if user is not authorized to view audits", async () => {
    const res = await request(app)
      .get("/api/governance/audit")
      .set("Cookie", regularCookie);
    expect(res.status).toBe(403);
  });

  it("should return audit logs successfully for admin", async () => {
    const res = await request(app)
      .get("/api/governance/audit")
      .set("Cookie", adminCookie);
    
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
