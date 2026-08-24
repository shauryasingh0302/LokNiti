import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject, createFundingPledge } from "../helpers/fixtures";

describe("POST /api/funding/pledges/:pledgeId/payment-proof", () => {
    let testAuth: any;
    let project: any;
    let pledge: any;

    beforeEach(async () => {
        testAuth = await createTestUser("admin");
        project = await createProject();
        pledge = await createFundingPledge({ projectId: project?.id });
    });

    afterEach(async () => {
        await db.fundingPledge.deleteMany();
        await db.project.deleteMany();
        await db.user.deleteMany();
    });

    it("should submit payment proof successfully", async () => {
        const response = await request(app)
            .post(`/api/funding/pledges/${pledge.id}/payment-proof`)
            .set("Cookie", testAuth.cookie)
            .send({
                reference: "txn_123456",
                paid_amount: 5000
            });

        expect([200, 201]).toContain(response.status);
    });

    it("should fail without auth", async () => {
         const response = await request(app)
            .post(`/api/funding/pledges/${pledge.id}/payment-proof`)
            .send({ reference: "txn_123456" });

        expect(response.status).toBe(401);
    });
});
