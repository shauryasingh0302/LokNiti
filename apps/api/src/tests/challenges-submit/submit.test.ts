import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

describe("POST /api/challenges/", () => {
    beforeEach(async () => {
        await db.challenge.deleteMany();
    });

    afterEach(async () => {
        await db.challenge.deleteMany();
    });

    it("should successfully create a challenge", async () => {
        const payload = {
            title: "Water leak in main street",
            description: "There is a massive water leak near the post office that needs immediate attention.",
            language: "en",
            reporter_name: "John Doe",
            reporter_phone: "9876543210",
            location: {
                district: "Central",
                locality: "Downtown",
                latitude: 28.6139,
                longitude: 77.2090
            },
            media_urls: ["http://example.com/image.jpg"]
        };

        const response = await request(app)
            .post("/api/challenges/")
            .send(payload);

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty("id");
        expect(response.body.title).toBe(payload.title);
        expect(response.body.location.district).toBe(payload.location.district);
        expect(response.body.status).toBe("received");
    });

    it("should fail validation if title is too short", async () => {
        const payload = {
            title: "shrt", // min 5
            description: "There is a massive water leak near the post office.",
            location: {
                district: "Central",
                locality: "Downtown"
            }
        };

        const response = await request(app)
            .post("/api/challenges/")
            .send(payload);

        expect(response.status).toBe(422);
    });

    it("should fail validation if reporter phone is invalid", async () => {
        const payload = {
            title: "Water leak in main street",
            description: "There is a massive water leak near the post office.",
            reporter_phone: "12345",
            location: {
                district: "Central",
                locality: "Downtown"
            }
        };

        const response = await request(app)
            .post("/api/challenges/")
            .send(payload);

        expect(response.status).toBe(422);
    });
});
