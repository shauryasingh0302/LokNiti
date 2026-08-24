import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("GET /api/marketplace/offers", () => {
  let userCookie: string;
  let projectId: string;

  beforeEach(async () => {
    const testUser = await createTestUser();
    userCookie = testUser.cookie;

    const project = await createProject();
    projectId = project.id;

    const partner = await db.industryPartner.create({ data: { name: "P1", sector: "Tech" } });
    await db.industryOffer.create({
      data: { partnerId: partner.id, projectId: projectId, offerType: "funding", title: "Offer 1", details: "Desc", amount: 100 },
    });
  });

  afterEach(async () => {
    await db.industryOffer.deleteMany();
    await db.industryPartner.deleteMany();
    await db.project.deleteMany();
    await db.user.deleteMany();
  });

  it("should return offers list", async () => {
    const res = await request(app)
      .get("/api/marketplace/offers")
      .set("Cookie", userCookie);
    
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0]).toHaveProperty("title", "Offer 1");
  });
});
