import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createProject, createChallenge } from "../helpers/fixtures";

describe("GET /api/dashboard/public-scorecard", () => {
    beforeEach(async () => {
        await db.challenge.deleteMany();
        await db.project.deleteMany();
        await db.fundingPledge.deleteMany();
    });

    it("should return public scorecard without authentication", async () => {
        // Create test data
        await createChallenge();
        await createProject();

        const res = await request(app).get("/api/dashboard/public-scorecard");

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty("challenges_reported");
    });
});
