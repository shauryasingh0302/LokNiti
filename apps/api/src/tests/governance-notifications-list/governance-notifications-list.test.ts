import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("GET /api/governance/notifications", () => {
  let user: any;

  beforeEach(async () => {
    user = await createTestUser();

    await db.notificationRecord.createMany({
      data: [
        { userId: user.user.id, title: "Test 1", body: "Msg 1", read: false, channel: "in_app", eventType: "system" },
        { userId: user.user.id, title: "Test 2", body: "Msg 2", read: true, channel: "in_app", eventType: "system" },
      ],
    });
  });

  afterEach(async () => {
    await db.notificationRecord.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).get("/api/governance/notifications");
    expect(res.status).toBe(401);
  });

  it("should return user notifications successfully", async () => {
    const res = await request(app)
      .get("/api/governance/notifications")
      .set("Cookie", user.cookie);
    
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0]).toHaveProperty("title");
  });
});
