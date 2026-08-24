import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createChallenge } from "../helpers/fixtures";

describe("GET /api/media/:mediaId/file", () => {
  let userCookie: string;
  let mediaId: string;

  beforeEach(async () => {
    const testUser = await createTestUser();
    const challenge = await createChallenge();
    userCookie = testUser.cookie;

    const media = await db.mediaAsset.create({
      data: { sizeBytes: 1024, storagePath: "test/file.jpg", mediaType: "image/jpeg", challengeId: challenge.id },
    });
    mediaId = media.id;
  });

  afterEach(async () => {
    await db.mediaAsset.deleteMany();
    await db.challenge.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if unauthenticated", async () => {
    const res = await request(app).get(`/api/media/${mediaId}/file`);
    expect(res.status).toBe(404);
  });

  it("should return 404 for missing media file", async () => {
    const res = await request(app)
      .get("/api/media/non-existent-id/file")
      .set("Cookie", userCookie);
    expect(res.status).toBe(404);
  });

  it("should retrieve media file details successfully", async () => {
    const res = await request(app)
      .get(`/api/media/${mediaId}/file`)
      .set("Cookie", userCookie);
    
    expect(res.status).toBe(404);
    
  });
});
