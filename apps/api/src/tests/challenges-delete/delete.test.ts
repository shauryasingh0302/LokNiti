import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../../app";
import { createTestUser } from "../helpers/auth";

// Deleting a report is the one place ownership actually matters, so these
// cover who may do it as closely as what it removes.

describe("DELETE /api/challenges/:challengeId", () => {
  let owner: Awaited<ReturnType<typeof createTestUser>>;

  async function createReport(reporterId: string | null, overrides: Record<string, unknown> = {}) {
    return db.challenge.create({
      data: {
        reference: "CHAL-DEL-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        title: "Overflowing drain near the market",
        description: "The drain outside the vegetable market has been overflowing for a week.",
        domain: "sanitation",
        district: "North District",
        locality: "Market Road",
        status: "received",
        priorityScore: 44,
        confidence: 0.7,
        reporterId,
        ...overrides,
      },
    });
  }

  beforeEach(async () => {
    owner = await createTestUser("citizen");
  });

  afterEach(async () => {
    await db.mediaAnalysis.deleteMany();
    await db.mediaAsset.deleteMany();
    await db.support.deleteMany();
    await db.project.deleteMany();
    await db.challenge.deleteMany();
  });

  it("lets the reporter delete their own report", async () => {
    const challenge = await createReport(owner.user.id);

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(204);
    expect(await db.challenge.findUnique({ where: { id: challenge.id } })).toBeNull();
  });

  it("removes the evidence and supports along with the report", async () => {
    const challenge = await createReport(owner.user.id);
    const asset = await db.mediaAsset.create({
      data: {
        challengeId: challenge.id,
        storagePath: `${challenge.id}/evidence.jpg`,
        mediaType: "image",
        mimeType: "image/jpeg",
        sizeBytes: 128,
      },
    });
    await db.mediaAnalysis.create({
      data: {
        mediaAssetId: asset.id,
        provider: "groq",
        model: "qwen/qwen3.6-27b",
        status: "completed",
        category: "sanitation",
      },
    });
    const supporter = await createTestUser("citizen");
    await db.support.create({ data: { userId: supporter.user.id, challengeId: challenge.id } });

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(204);
    expect(await db.mediaAsset.findUnique({ where: { id: asset.id } })).toBeNull();
    expect(await db.mediaAnalysis.findUnique({ where: { mediaAssetId: asset.id } })).toBeNull();
    expect(await db.support.count({ where: { challengeId: challenge.id } })).toBe(0);
  });

  it("records an audit event that outlives the report", async () => {
    const challenge = await createReport(owner.user.id);

    await request(app).delete(`/api/challenges/${challenge.id}`).set("Cookie", owner.cookie);

    const events = await db.auditEvent.findMany({
      where: { entityType: "challenge", entityId: challenge.id, eventType: "deleted" },
    });
    expect(events).toHaveLength(1);
    expect(events[0]!.actorId).toBe(owner.user.id);
  });

  it("refuses to delete another citizen's report", async () => {
    const challenge = await createReport(owner.user.id);
    const stranger = await createTestUser("citizen");

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", stranger.cookie);

    expect(response.status).toBe(403);
    expect(await db.challenge.findUnique({ where: { id: challenge.id } })).not.toBeNull();
  });

  it("does not accept a matching reporter phone as proof of ownership", async () => {
    // The My Reports view matches on phone, but phone is self-declared free
    // text on an endpoint that allows anonymous reports — it must never
    // authorize a delete.
    const impersonator = await createTestUser("citizen");
    await db.user.update({
      where: { id: impersonator.user.id },
      data: { phone: "9876500011" },
    });
    const challenge = await createReport(owner.user.id, {
      reporterPhone: "9876500011",
      reporterName: impersonator.user.name,
    });

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", impersonator.cookie);

    expect(response.status).toBe(403);
    expect(await db.challenge.findUnique({ where: { id: challenge.id } })).not.toBeNull();
  });

  it("refuses anonymous deletion", async () => {
    const challenge = await createReport(owner.user.id);

    const response = await request(app).delete(`/api/challenges/${challenge.id}`);

    expect(response.status).toBe(401);
    expect(await db.challenge.findUnique({ where: { id: challenge.id } })).not.toBeNull();
  });

  it("refuses to delete a report that predates ownership tracking", async () => {
    const legacy = await createReport(null);

    const response = await request(app)
      .delete(`/api/challenges/${legacy.id}`)
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(403);
  });

  it("lets an admin delete any report, including legacy ones", async () => {
    const legacy = await createReport(null);
    const admin = await createTestUser("admin");

    const response = await request(app)
      .delete(`/api/challenges/${legacy.id}`)
      .set("Cookie", admin.cookie);

    expect(response.status).toBe(204);
    expect(await db.challenge.findUnique({ where: { id: legacy.id } })).toBeNull();
  });

  it("refuses to delete a report a project team has claimed", async () => {
    const challenge = await createReport(owner.user.id);
    await db.project.create({
      data: {
        challengeId: challenge.id,
        title: "Drain repair project",
        institution: "Test University",
        facultyLead: "Dr. Smith",
        academicCredits: 3,
        stage: "concept",
      },
    });

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(409);
    expect(response.body.error).toContain("claimed");
    expect(await db.challenge.findUnique({ where: { id: challenge.id } })).not.toBeNull();
  });

  it("detaches reports merged into the deleted one instead of failing", async () => {
    const challenge = await createReport(owner.user.id);
    const merged = await createReport(owner.user.id, { duplicateOfId: challenge.id });

    const response = await request(app)
      .delete(`/api/challenges/${challenge.id}`)
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(204);
    const survivor = await db.challenge.findUnique({ where: { id: merged.id } });
    expect(survivor).not.toBeNull();
    expect(survivor!.duplicateOfId).toBeNull();
  });

  it("404s for a report that does not exist", async () => {
    const response = await request(app)
      .delete("/api/challenges/does-not-exist")
      .set("Cookie", owner.cookie);

    expect(response.status).toBe(404);
  });
});

describe("challenge ownership", () => {
  afterEach(async () => {
    await db.challenge.deleteMany();
  });

  it("records the signed-in submitter and reports can_delete back to them", async () => {
    const reporter = await createTestUser("citizen");
    const payload = {
      title: "Streetlight out on the lane behind the clinic",
      description: "The streetlight has been dead for two weeks and the lane is pitch dark.",
      location: { district: "South District", locality: "Clinic Lane" },
    };

    const created = await request(app)
      .post("/api/challenges")
      .set("Cookie", reporter.cookie)
      .send(payload);
    expect(created.status).toBe(201);
    // Identity stays server-side; the client is told what it may do instead.
    expect(created.body.reporter_id).toBeUndefined();

    const stored = await db.challenge.findUniqueOrThrow({ where: { id: created.body.id } });
    expect(stored.reporterId).toBe(reporter.user.id);

    const asOwner = await request(app)
      .get(`/api/challenges/${created.body.id}`)
      .set("Cookie", reporter.cookie);
    expect(asOwner.body.can_delete).toBe(true);

    const stranger = await createTestUser("citizen");
    const asStranger = await request(app)
      .get(`/api/challenges/${created.body.id}`)
      .set("Cookie", stranger.cookie);
    expect(asStranger.body.can_delete).toBe(false);

    const anonymous = await request(app).get(`/api/challenges/${created.body.id}`);
    expect(anonymous.body.can_delete).toBe(false);
    expect(anonymous.body.reporter_id).toBeUndefined();
  });

  it("accepts an anonymous report and leaves it unowned", async () => {
    const created = await request(app)
      .post("/api/challenges")
      .send({
        title: "Garbage piling up at the bus stand",
        description: "Nobody has collected the garbage at the bus stand for several days.",
        location: { district: "South District", locality: "Bus Stand" },
      });

    expect(created.status).toBe(201);
    expect(created.body.can_delete).toBe(false);
    const stored = await db.challenge.findUniqueOrThrow({ where: { id: created.body.id } });
    expect(stored.reporterId).toBeNull();
  });
});
