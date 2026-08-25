import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";
import { createTestUser } from "../helpers/auth";
import { createProject } from "../helpers/fixtures";

describe("Scheme Matches API", () => {
    let testAuth: any;
    let project: any;

    beforeEach(async () => {
        testAuth = await createTestUser("faculty");
        project = await createProject();
    });

    afterEach(async () => {
        await db.projectSchemeMatch.deleteMany?.();
        await db.project.deleteMany();
        await db.user.deleteMany();
    });

    it("POST /api/funding/projects/:projectId/scheme-matches should find matches", async () => {
        const response = await request(app)
            .post(`/api/funding/projects/${project.id}/scheme-matches`)
            .set("Cookie", testAuth.cookie);

        expect([200, 201]).toContain(response.status);
    });

    it("GET /api/funding/projects/:projectId/scheme-matches should list matches", async () => {
        const response = await request(app)
            .get(`/api/funding/projects/${project.id}/scheme-matches`)
            .set("Cookie", testAuth.cookie);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });
});
