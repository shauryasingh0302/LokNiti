import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/marketplace/partners/:partnerId/offers", () => {
  let adminCookie: string;
  let partnerId: string;
  let projectId: string;

  beforeEach(async () => {
    const adminUser = await createTestUser("admin");
    adminCookie = adminUser.cookie;

    const partner = await db.industryPartner.create({ data: { name: "P1", sector: "Tech" } });
    partnerId = partner.id;

    const project = await createProject();
    projectId = project.id;
  });

  afterEach(async () => {
    await db.industryOffer.deleteMany();
    await db.industryPartner.deleteMany();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).post(`/api/marketplace/partners/${partnerId}/offers`);
    expect(res.status).toBe(401);
  });

  it("should create an offer successfully", async () => {
    const res = await request(app)
      .post(`/api/marketplace/partners/${partnerId}/offers`)
      .set("Cookie", adminCookie)
      .send({ project_id: projectId, offer_type: "funding", title: "New Offer", details: "Details", amount: 50 });
    
    expect([200, 201]).toContain(res.status);
    expect(res.body.title).toBe("New Offer");
  });
});
