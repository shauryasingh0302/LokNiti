import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../../tests/helpers/auth";

describe("POST /api/challenges/:challengeId/media/:mediaId/transcribe", () => {
    let authorizedUser: any;
    let unauthorizedUser: any;
    let challengeId: string;
    let mediaId: string;

    beforeEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        await db.user.deleteMany();

        authorizedUser = await createTestUser("faculty");
        unauthorizedUser = await createTestUser("panchayat"); // transcription requires faculty, govt, admin
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-MED5",
                title: "Media transcription test",
                description: "Testing media transcription",
                domain: "education",
                district: "North",
                locality: "Sector 1",
                status: "received",
                priorityScore: 20,
                confidence: 0.8
            }
        });
        challengeId = challenge.id;

        const media = await db.mediaAsset.create({
            data: {
                challengeId: challenge.id,
                storagePath: "challenges/3/audio.mp3",
                mediaType: "audio",
                originalFilename: "audio.mp3",
                mimeType: "audio/mpeg",
                sizeBytes: 1024,
                transcriptionStatus: "not_requested"
            }
        });
        mediaId = media.id;
    });

    afterEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        await db.user.deleteMany();
    });

    it("should allow authorized user to request transcription", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/transcribe`)
            .set("Cookie", authorizedUser.cookie);
            
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("status");
    });

    it("should deny access to unauthorized user (panchayat)", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/transcribe`)
            .set("Cookie", unauthorizedUser.cookie);
            
        expect(response.status).toBe(403);
    });

    it("should deny access if no token is provided", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/transcribe`);
            
        expect(response.status).toBe(401);
    });
});
