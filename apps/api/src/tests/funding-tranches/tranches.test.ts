import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject, createFundingPledge } from "../helpers/fixtures";

describe("Tranches API endpoints", () => {
    let testAuth: any;
    let project: any;
    let pledge: any;
    let milestone: any;

    beforeEach(async () => {
        testAuth = await createTestUser("admin");
        project = await createProject();
        pledge = await createFundingPledge({ projectId: project?.id });
        milestone = await db.milestone.create({
            data: {
                projectId: project.id,
                title: "First half",
                description: "Halfway there",
                expectedCompletion: new Date(),
                status: "pending"
            }
        });
    });

    afterEach(async () => {
        await db.trancheRelease.deleteMany();
        await db.fundingPledge.deleteMany();
        await db.milestone.deleteMany();
        await db.project.deleteMany();
        await db.user.deleteMany();
    });

    it("POST /api/funding/pledges/:pledgeId/tranches should create tranche", async () => {
        const response = await request(app)
            .post(`/api/funding/pledges/${pledge.id}/tranches`)
            .set("Cookie", testAuth.cookie)
            .send({
                amount: 250,
                milestone_id: milestone.id
            });

        expect([200, 201]).toContain(response.status);
    });

    it("GET /api/funding/pledges/:pledgeId/tranches should list tranches", async () => {
        // Create one first
        await request(app)
            .post(`/api/funding/pledges/${pledge.id}/tranches`)
            .set("Cookie", testAuth.cookie)
            .send({ amount: 250, milestone_id: milestone.id });

        const response = await request(app)
            .get(`/api/funding/pledges/${pledge.id}/tranches`)
            .set("Cookie", testAuth.cookie);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(1);
    });
});
