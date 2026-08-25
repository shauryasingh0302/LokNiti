import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../../tests/helpers/auth";

describe("POST /api/challenges/:challengeId/review", () => {
    let adminAuth: any;
    let normalUserAuth: any;
    let challengeId: string;

    beforeEach(async () => {
        await db.challenge.deleteMany();
        await db.user.deleteMany();

        adminAuth = await createTestUser("admin");
        normalUserAuth = await createTestUser("citizen");
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-REV2",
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
        challengeId = challenge.id;
    });

    afterEach(async () => {
        await db.challenge.deleteMany();
        await db.user.deleteMany();
    });

    it("should allow admin to review a challenge", async () => {
        const payload = {
            decision: "approve",
            notes: "Looks valid and actionable."
        };

        const response = await request(app)
            .post(`/api/challenges/${challengeId}/review`)
            .set("Cookie", adminAuth.cookie)
            .send(payload);
            
        expect(response.status).toBe(200);
        expect(response.body.status).toBe("verified");
    });

    it("should allow merging as duplicate", async () => {
        const existingChallenge = await db.challenge.create({
            data: {
                reference: "CHAL-EXIST",
                title: "Existing Issue",
                description: "Already tracked",
                domain: "education",
                district: "Central",
                locality: "Block A",
                status: "verified",
                priorityScore: 80,
                confidence: 0.9,
            }
        });

        const payload = {
            decision: "merge_duplicate",
            notes: "Duplicate of existing issue.",
            duplicate_of: existingChallenge.id
        };

        const response = await request(app)
            .post(`/api/challenges/${challengeId}/review`)
            .set("Cookie", adminAuth.cookie)
            .send(payload);
            
        expect(response.status).toBe(200);
        expect(response.body.status).toBe("duplicate");
        expect(response.body.analysis.duplicate_of).toBe(existingChallenge.id);
    });

    it("should reject invalid decisions", async () => {
        const payload = {
            decision: "invalid_decision",
            notes: "Notes"
        };

        const response = await request(app)
            .post(`/api/challenges/${challengeId}/review`)
            .set("Cookie", adminAuth.cookie)
            .send(payload);
            
        expect(response.status).toBe(422);
    });

    it("should deny access to normal users", async () => {
        const payload = {
            decision: "approve",
            notes: "Should not work"
        };

        const response = await request(app)
            .post(`/api/challenges/${challengeId}/review`)
            .set("Cookie", normalUserAuth.cookie)
            .send(payload);
            
        expect(response.status).toBe(403);
    });
});
