import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import fs from "fs";
import path from "path";

describe("POST /api/challenges/:challengeId/media", () => {
    let challengeId: string;
    const testImagePath = path.join(__dirname, "test-image.jpg");

    beforeEach(async () => {
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
        
        const challenge = await db.challenge.create({
            data: {
                reference: "CHAL-MED1",
                title: "Media upload test",
                description: "Testing media uploads",
                domain: "urban_infrastructure",
                district: "West District",
                locality: "Sector 9",
                status: "received",
                priorityScore: 30,
                confidence: 0.6
            }
        });
        challengeId = challenge.id;

        // Create a dummy file
        fs.writeFileSync(testImagePath, "dummy content");
    });

    afterEach(async () => {
        if (fs.existsSync(testImagePath)) {
            try { fs.unlinkSync(testImagePath); } catch (e) {}
        }
        await db.mediaAsset.deleteMany();
        await db.challenge.deleteMany();
    });

    it("should successfully upload media", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media`)
            .attach("file", testImagePath);
            
        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty("id");
        
    });

    it("should fail if no file is provided", async () => {
        const response = await request(app)
            .post(`/api/challenges/${challengeId}/media`);
            
        expect(response.status).toBe(400); // Bad Request error from controller
    });

    it("should fail for non-existent challenge ID", async () => {
        const fakeId = "c" + "fake".repeat(6);
        const response = await request(app)
            .post(`/api/challenges/${fakeId}/media`)
            .attach("file", testImagePath);
            
        expect(response.status).toBe(404);
    });
});
