import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

describe("GET /api/projects/", () => {
  beforeEach(async () => {
    // Setup test data
  });

  afterEach(async () => {
    await db.project.deleteMany();
  });

  it("should fetch a list of projects", async () => {
    const res = await request(app).get("/api/projects/");
    
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
