import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";

describe("POST /api/governance/notifications/:notificationId/read", () => {
  let user: any;
  let notificationId: string;

  beforeEach(async () => {
    user = await createTestUser();

    const notif = await db.notificationRecord.create({
      data: { userId: user.user.id, title: "Test", body: "Msg", read: false, channel: "in_app", eventType: "system" },
    });
    notificationId = notif.id;
  });

  afterEach(async () => {
    await db.notificationRecord.deleteMany();
    await db.user.deleteMany();
  });

  it("should return 401 if not authenticated", async () => {
    const res = await request(app).post(`/api/governance/notifications/${notificationId}/read`);
    expect(res.status).toBe(401);
  });

  it("should return 404 for invalid notification id", async () => {
    const res = await request(app)
      .post("/api/governance/notifications/invalid-id/read")
      .set("Cookie", user.cookie);
    expect(res.status).toBe(404);
  });

  it("should mark notification as read", async () => {
    const res = await request(app)
      .post(`/api/governance/notifications/${notificationId}/read`)
      .set("Cookie", user.cookie);
    
    expect(res.status).toBe(200);
    
    const updatedNotif = await db.notificationRecord.findUnique({ where: { id: notificationId }});
    expect(updatedNotif?.read).toBe(true);
  });
});
