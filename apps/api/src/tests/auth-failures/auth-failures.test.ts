import { describe, expect, it } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../../app";

/**
 * Pins the status + code of every auth failure the login and signup forms have
 * to render. apps/web/lib/auth/errors.ts maps exactly these codes to user-facing
 * copy, so a change here means a change there.
 *
 * NODE_ENV is "test" under vitest, which makes
 * emailAndPassword.requireEmailVerification true (see apps/api/src/config) —
 * matching production. Two sign-up behaviours follow from that flag and are
 * called out on the cases below.
 */

const ORIGIN = "http://localhost:3000";
const PASSWORD = "Password123!";

function uniqueEmail(label: string) {
  return `auth-fail-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
}

const signUp = (body: Record<string, unknown>) =>
  request(app).post("/api/auth/sign-up/email").set("Origin", ORIGIN).send(body);

const signIn = (body: Record<string, unknown>) =>
  request(app).post("/api/auth/sign-in/email").set("Origin", ORIGIN).send(body);

async function createVerifiedUser(label: string) {
  const email = uniqueEmail(label);
  await signUp({ name: "Test User", email, password: PASSWORD });
  await db.user.update({ where: { email }, data: { emailVerified: true } });
  return email;
}

describe("POST /api/auth/sign-in/email failures", () => {
  it("collapses a wrong password into 401 INVALID_EMAIL_OR_PASSWORD", async () => {
    const email = await createVerifiedUser("wrong-password");

    const res = await signIn({ email, password: "TotallyWrongPassword!" });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("gives an unknown email the same 401 code (no account enumeration)", async () => {
    const res = await signIn({ email: uniqueEmail("no-such-user"), password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("rejects a malformed email with 400 INVALID_EMAIL", async () => {
    const res = await signIn({ email: "not-an-email", password: PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_EMAIL");
  });

  it("rejects a missing field with 400 VALIDATION_ERROR naming the field", async () => {
    const res = await signIn({ email: uniqueEmail("missing-password") });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    // The frontend parses the field name out of this prefix — the `issues`
    // array is not serialized into the response.
    expect(res.body.message).toContain("[body.password]");
  });

  it("rejects an unverified account with 403 EMAIL_NOT_VERIFIED", async () => {
    const email = uniqueEmail("unverified");
    await signUp({ name: "Test User", email, password: PASSWORD });

    const res = await signIn({ email, password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("rejects a banned account with 403 BANNED_USER", async () => {
    const email = await createVerifiedUser("banned");
    await db.user.update({
      where: { email },
      data: { banned: true, banReason: "Spam" },
    });

    const res = await signIn({ email, password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("BANNED_USER");
    expect(await db.session.count({ where: { user: { email } } })).toBe(0);
  });

  it("signs in again once an expired ban lapses", async () => {
    const email = await createVerifiedUser("ban-expired");
    await db.user.update({
      where: { email },
      data: {
        banned: true,
        banReason: "Temporary",
        banExpires: new Date(Date.now() - 60_000),
      },
    });

    const res = await signIn({ email, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(await db.user.findUniqueOrThrow({ where: { email } })).toMatchObject({
      banned: false,
      banReason: null,
    });
  });

  it("signs in a verified, unbanned account", async () => {
    const email = await createVerifiedUser("happy-path");

    const res = await signIn({ email, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.headers["set-cookie"]?.join()).toContain("better-auth.session_token=");
  });
});

describe("POST /api/auth/sign-up/email failures", () => {
  it("rejects a short password with 400 PASSWORD_TOO_SHORT", async () => {
    const email = uniqueEmail("short-password");

    const res = await signUp({ name: "Test User", email, password: "short1!" });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("PASSWORD_TOO_SHORT");
    expect(await db.user.findUnique({ where: { email } })).toBeNull();
  });

  it("rejects a malformed email with 400 VALIDATION_ERROR naming the field", async () => {
    // Unlike /sign-in/email, sign-up's body schema types email as z.email(), so
    // better-call rejects it before the handler's own INVALID_EMAIL check runs.
    const res = await signUp({ name: "Test User", email: "nope", password: PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toContain("[body.email]");
  });

  it("rejects a missing name with 400 VALIDATION_ERROR naming the field", async () => {
    const res = await signUp({ email: uniqueEmail("missing-name"), password: PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toContain("[body.name]");
  });

  it("answers a duplicate email with a synthetic success while verification is required", async () => {
    // requireEmailVerification is on here (test/production), so better-auth
    // hides the duplicate: same 200 shape, no session, no second row. The form
    // therefore routes to /verify-email rather than reporting the collision.
    const email = uniqueEmail("duplicate");
    await signUp({ name: "First", email, password: PASSWORD });

    const res = await signUp({ name: "Second", email, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeNull();
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("creates the account without a session while verification is required", async () => {
    // token === null is what the form reads to decide between /workspace and
    // /verify-email; with requireEmailVerification off (local dev) the same
    // request returns a token instead, and a duplicate returns 422
    // USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL.
    const email = uniqueEmail("created");

    const res = await signUp({ name: "Test User", email, password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeNull();
    expect(res.body.user.email).toBe(email);
  });
});
