import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject, createFundingPledge } from "../helpers/fixtures";

describe("POST /api/funding/pledges/:pledgeId/payment-proof/decision", () => {
    let adminCookie: string;
    let pledge: any;

    beforeEach(async () => {
        const adminAuth = await createTestUser("admin");
        adminCookie = adminAuth.cookie;
        const project = await createProject();
        pledge = await createFundingPledge({ projectId: project?.id });
    });

    afterEach(async () => {
        await db.fundingPledge.deleteMany();
        await db.project.deleteMany();
        await db.user.deleteMany();
    });

    it("should allow admin to approve payment proof", async () => {
        const response = await request(app)
            .post(`/api/funding/pledges/${pledge.id}/payment-proof/decision`)
            .set("Cookie", adminCookie)
            .send({ approve: true });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("funded");
    });
});
