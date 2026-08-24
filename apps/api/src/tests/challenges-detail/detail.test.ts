import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

describe("GET /api/challenges/:challengeId", () => {
    let challengeId: string;

    beforeEach(async () => {
        await db.challenge.deleteMany();
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-DET1",
                title: "Broken streetlight",
                description: "Streetlight is out for 3 days",
                domain: "urban_infrastructure",
                district: "West District",
                locality: "Sector 9",
                status: "received",
                priorityScore: 30,
                confidence: 0.6
            }
        });
        challengeId = challenge.id;
    });

    afterEach(async () => {
        await db.challenge.deleteMany();
    });

    it("should return challenge details for a valid ID", async () => {
        const response = await request(app).get(`/api/challenges/${challengeId}`);
        
        expect(response.status).toBe(200);
        expect(response.body.id).toBe(challengeId);
        expect(response.body.title).toBe("Broken streetlight");
    });

    it("should return 404 for non-existent challenge ID", async () => {
        // Use a valid CUID format that does not exist
        const fakeId = "c" + "fake".repeat(6);
        const response = await request(app).get(`/api/challenges/${fakeId}`);
        
        expect(response.status).toBe(404);
    });
});
