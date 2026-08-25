import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../../app";
import { createTestUser } from "../helpers/auth";

// GET /api/challenges?mine=true answers "which reports are mine?" from
// reporter_id — the account that filed the report — and never from
// reporter_name/reporter_phone, which are self-declared free text on an
// endpoint that also accepts anonymous submissions.

describe("GET /api/challenges?mine=true", () => {
  let reporter: Awaited<ReturnType<typeof createTestUser>>;
  let other: Awaited<ReturnType<typeof createTestUser>>;

  async function createReport(
    reporterId: string | null,
    overrides: Record<string, unknown> = {},
  ) {
    return db.challenge.create({
      data: {
        reference: "CHAL-MINE-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        title: "Broken streetlight on the approach road",
        description: "The streetlight outside the community hall has been dead for a fortnight.",
        domain: "urban_infrastructure",
        district: "North District",
        locality: "Community Hall Road",
        status: "received",
        priorityScore: 40,
        confidence: 0.7,
        reporterId,
        ...overrides,
      },
    });
  }

  beforeEach(async () => {
    await db.challenge.deleteMany();
    reporter = await createTestUser("citizen");
    other = await createTestUser("citizen");
  });

  afterEach(async () => {
    await db.challenge.deleteMany();
  });

  it("returns only the reports filed by the requesting account", async () => {
    const own = await createReport(reporter.user.id);
    await createReport(other.user.id);
    await createReport(null);

    const response = await request(app)
      .get("/api/challenges?mine=true")
      .set("Cookie", reporter.cookie);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].id).toBe(own.id);
  });

  it("ignores a matching reporter_name on someone else's report", async () => {
    await createReport(other.user.id, { reporterName: reporter.user.name });

    const response = await request(app)
      .get("/api/challenges?mine=true")
      .set("Cookie", reporter.cookie);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(0);
  });

  it("returns nothing for an anonymous caller", async () => {
    await createReport(reporter.user.id);
    await createReport(null);

    const response = await request(app).get("/api/challenges?mine=true");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(0);
  });

  it("still returns the full feed when mine is absent", async () => {
    await createReport(reporter.user.id);
    await createReport(null);

    const response = await request(app)
      .get("/api/challenges")
      .set("Cookie", reporter.cookie);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

  it("combines with the existing filters", async () => {
    await createReport(reporter.user.id, { domain: "sanitation" });
    await createReport(reporter.user.id, { domain: "water_management" });

    const response = await request(app)
      .get("/api/challenges?mine=true&domain=sanitation")
      .set("Cookie", reporter.cookie);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].analysis.domain).toBe("sanitation");
  });

  it("rejects a non-boolean mine value", async () => {
    const response = await request(app).get("/api/challenges?mine=maybe");
    expect(response.status).toBe(422);
  });
});
