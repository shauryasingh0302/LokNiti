import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createChallenge } from "../helpers/fixtures";

describe("POST /api/projects/", () => {
  let faculty: any;
  let student: any;
  let challengeId: string;

  beforeEach(async () => {
    faculty = await createTestUser("faculty");
    student = await createTestUser("student");
    const chal = await createChallenge({ status: "verified" }); // Pass status verified!
    challengeId = chal.id;
  });

  afterEach(async () => {
    await db.project.deleteMany();
    await db.challenge.deleteMany();
    await db.user.deleteMany();
  });

  it("should create a project successfully when authorized", async () => {
    const res = await request(app)
      .post("/api/projects/")
      .set("Cookie", faculty.cookie)
      .send({
        challenge_id: challengeId,
        title: "Valid Project Title",
        institution: "Test University",
        faculty_lead: "Dr. Smith",
        student_team: ["student1", "student2"],
        academic_credits: 4,
        requested_budget: 1000
      });
    
    if (res.status !== 201) console.error("PROJECTS CREATE 409 ERROR:", res.body); expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body.title).toBe("Valid Project Title");
  });

  it("should return 403 for unauthorized role", async () => {
    const res = await request(app)
      .post("/api/projects/")
      .set("Cookie", student.cookie)
      .send({
        challenge_id: challengeId,
        title: "Valid Project Title",
        institution: "Test University",
        faculty_lead: "Dr. Smith",
        student_team: ["student1", "student2"],
        academic_credits: 4,
        requested_budget: 1000
      });
    
    expect(res.status).toBe(403);
  });

  it("should return 422 for missing required fields", async () => {
    const res = await request(app)
      .post("/api/projects/")
      .set("Cookie", faculty.cookie)
      .send({});
    
    expect(res.status).toBe(422);
  });
});
