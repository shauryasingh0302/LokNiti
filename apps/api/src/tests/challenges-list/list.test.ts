import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

describe("GET /api/challenges/", () => {
    beforeEach(async () => {
        await db.challenge.deleteMany();
        
        // Seed some data
        await db.challenge.createMany({
            data: [
                {
                    reference: "CHAL-111",
                    title: "Road damage",
                    description: "Pothole in sector 4",
                    domain: "urban_infrastructure",
                    district: "North District",
                    locality: "Sector 4",
                    status: "under_review",
                    priorityScore: 50,
                    confidence: 0.8
                },
                {
                    reference: "CHAL-222",
                    title: "No water supply",
                    description: "Tap dry for 2 days",
                    domain: "water_management",
                    district: "South District",
                    locality: "Phase 1",
                    status: "verified",
                    priorityScore: 80,
                    confidence: 0.9
                }
            ]
        });
    });

    afterEach(async () => {
        await db.challenge.deleteMany();
    });

    it("should return a list of challenges", async () => {
        const response = await request(app).get("/api/challenges/");
        
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(2);
    });

    it("should filter by domain", async () => {
        const response = await request(app).get("/api/challenges/?domain=water_management");
        
        expect(response.status).toBe(200);
        expect(response.body.length).toBe(1);
        expect(response.body[0].title).toBe("No water supply");
    });

    it("should filter by district", async () => {
        const response = await request(app).get("/api/challenges/?district=North District");
        
        expect(response.status).toBe(200);
        expect(response.body.length).toBe(1);
        expect(response.body[0].title).toBe("Road damage");
    });
    
    it("should return 400 for invalid domain filter", async () => {
        const response = await request(app).get("/api/challenges/?domain=invalid_domain");
        expect(response.status).toBe(422);
    });
});
