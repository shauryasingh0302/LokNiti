import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

describe("GET /api/challenges/:challengeId/media", () => {
    let challengeId: string;

    beforeEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-MED2",
                title: "Media list test",
                description: "Testing media list",
                domain: "urban_infrastructure",
                district: "West",
                locality: "Sector 10",
                status: "received",
                priorityScore: 20,
                confidence: 0.8
            }
        });
        challengeId = challenge.id;

        await db.mediaAsset.create({
            data: {
                challengeId: challenge.id,
                storagePath: "challenges/1/test.jpg",
                mediaType: "image",
                originalFilename: "test.jpg",
                mimeType: "image/jpeg",
                sizeBytes: 1024
            }
        });
    });

    afterEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
    });

    it("should return a list of media assets for the challenge", async () => {
        const response = await request(app).get(`/api/challenges/${challengeId}/media`);
        
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(1);
        expect(response.body[0].challenge_id).toBe(challengeId);
    });

    it("should return empty array for challenge with no media", async () => {
        const newChallenge = await db.challenge.create({
            data: {
                reference: "CHAL-MED3",
                title: "Empty Media",
                description: "Testing empty media list",
                domain: "urban_infrastructure",
                district: "West",
                locality: "Sector 11",
                status: "received",
                priorityScore: 20,
                confidence: 0.8
            }
        });

        const response = await request(app).get(`/api/challenges/${newChallenge.id}/media`);
        
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(0);
    });
});
