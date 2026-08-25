import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("POST /api/funding/projects/:projectId/pledges", () => {
    let testAuth: any;
    let project: any;

    beforeEach(async () => {
        testAuth = await createTestUser("industry");
        project = await createProject();
    });

    afterEach(async () => {
        await db.fundingPledge.deleteMany();
        await db.project.deleteMany();
        await db.user.deleteMany();
    });

    it("should create a pledge successfully", async () => {
        const response = await request(app)
            .post(`/api/funding/projects/${project.id}/pledges`)
            .set("Cookie", testAuth.cookie)
            .send({
                amount: 500,
                pledger_name: "Test Pledger"
            });

        expect([200, 201]).toContain(response.status);
    });

    it("should fail without auth", async () => {
         const response = await request(app)
            .post(`/api/funding/projects/${project.id}/pledges`)
            .send({
                amount: 500,
                pledger_name: "Test Pledger"
            });

        expect(response.status).toBe(401);
    });

    it("should fail if validation fails", async () => {
        const response = await request(app)
           .post(`/api/funding/projects/${project.id}/pledges`)
           .set("Cookie", testAuth.cookie)
           .send({
               amount: -100 // invalid amount
           });

       expect(response.status).toBe(422);
   });
});
