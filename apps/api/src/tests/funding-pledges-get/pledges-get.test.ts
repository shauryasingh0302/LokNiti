import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createProject, createFundingPledge } from "../helpers/fixtures";

describe("GET /api/funding/projects/:projectId/pledges", () => {
    let project: any;

    beforeEach(async () => {
        project = await createProject();
        await createFundingPledge({ projectId: project?.id });
    });

    afterEach(async () => {
        await db.fundingPledge.deleteMany();
        await db.project.deleteMany();
    });

    it("should get all pledges for a project", async () => {
        const response = await request(app)
            .get(`/api/funding/projects/${project.id}/pledges`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(1);
        expect(response.body[0].amount).toBe(5000);
    });
});
