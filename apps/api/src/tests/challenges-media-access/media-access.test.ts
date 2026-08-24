import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../../tests/helpers/auth";

describe("POST /api/challenges/:challengeId/media/:mediaId/access", () => {
    let authorizedUser: any;
    let unauthorizedUser: any;
    let challengeId: string;
    let mediaId: string;

    beforeEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        await db.user.deleteMany();

        authorizedUser = await createTestUser("admin");
        unauthorizedUser = await createTestUser("citizen");
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-MED4",
                title: "Media access test",
                description: "Testing media access",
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
                storagePath: "challenges/2/test.jpg",
                mediaType: "image",
                originalFilename: "test.jpg",
                mimeType: "image/jpeg",
                sizeBytes: 1024
            }
        });
        mediaId = media.id;
    });

    afterEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        await db.user.deleteMany();
    });

    it("should allow authorized user to get access url", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/access`)
            .set("Cookie", authorizedUser.cookie);
            
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("url");
    });

    it("should deny access to unauthorized user (citizen)", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/access`)
            .set("Cookie", unauthorizedUser.cookie);
            
        expect(response.status).toBe(403);
    });

    it("should deny access if no token is provided", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media/${mediaId}/access`);
            
        expect(response.status).toBe(401);
    });
});
