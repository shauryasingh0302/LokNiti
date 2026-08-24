import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../../tests/helpers/auth";

describe("GET /api/challenges/review-queue", () => {
    let adminAuth: any;
    let normalUserAuth: any;

    beforeEach(async () => {
        await db.challenge.deleteMany();
        await db.user.deleteMany();

        adminAuth = await createTestUser("admin");
        normalUserAuth = await createTestUser("citizen");
        
        await db.challenge.create({
            data: {
                reference: "CHAL-REV1",
                title: "Needs Review",
                description: "Flagged for manual review",
                domain: "education",
                district: "Central",
                locality: "Block A",
                status: "under_review",
                priorityScore: 70,
                confidence: 0.5,
                needsManualReview: true,
                reviewStatus: "pending"
            }
        });
    });

    afterEach(async () => {
        await db.challenge.deleteMany();
        await db.user.deleteMany();
    });

    it("should allow admin to access review queue", async () => {
        const response = await request(app)
            .get("/api/challenges/review-queue")
            .set("Cookie", adminAuth.cookie);
            
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    it("should deny access to normal users", async () => {
        const response = await request(app)
            .get("/api/challenges/review-queue")
            .set("Cookie", normalUserAuth.cookie);
            
        expect(response.status).toBe(403);
    });

    it("should deny access if no auth is provided", async () => {
        const response = await request(app)
            .get("/api/challenges/review-queue");
            
        expect(response.status).toBe(401);
    });
});
