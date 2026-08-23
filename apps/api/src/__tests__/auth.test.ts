import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../app";


// Requires the test database's schema to be up to date. From packages/database: npx prisma db push --url postgresql://postgres:postgres@localhost:5432/collab-editor-test

const ORIGIN = "http://localhost:3000";
const PASSWORD = "Password123!";

function uniqueEmail(label: string) {
  return `test-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
}

async function signUp(email: string, name = "Test User", password = PASSWORD) {
  return request(app)
    .post("/api/auth/sign-up/email")
    .set("Origin", ORIGIN)
    .send({ name, email, password });
}

async function markVerified(email: string) {
  await db.user.update({ where: { email }, data: { emailVerified: true } });
}

describe("auth", () => {
  const createdEmails: string[] = [];

  afterAll(async () => {
    await db.session.deleteMany({
      where: { user: { email: { in: createdEmails } } },
    });
    await db.account.deleteMany({
      where: { user: { email: { in: createdEmails } } },
    });
    await db.user.deleteMany({ where: { email: { in: createdEmails } } });
    await db.$disconnect();
  });

  it("creates a linked credential account atomically on sign-up", async () => {
    const email = uniqueEmail("signup-atomic");
    createdEmails.push(email);

    const res = await signUp(email);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);

    const user = await db.user.findUniqueOrThrow({ where: { email } });
    const account = await db.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    expect(account).not.toBeNull();
    expect(account?.issuer).toBe("local:credential");
  });

  it("rejects a password shorter than the configured minimum", async () => {
    const email = uniqueEmail("weak-password");

    const res = await signUp(email, "Weak", "short1!");

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("PASSWORD_TOO_SHORT");
    expect(await db.user.findUnique({ where: { email } })).toBeNull();
  });

  it("does not create a duplicate row or reveal an email is already registered", async () => {
    const email = uniqueEmail("dup-check");
    createdEmails.push(email);

    await signUp(email, "Original");
    const res = await signUp(email, "Duplicate");

    expect(res.status).toBe(200); // synthetic response, indistinguishable from success
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("rejects sign-in for an unverified email", async () => {
    const email = uniqueEmail("unverified-login");
    createdEmails.push(email);
    await signUp(email);

    const res = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("rejects sign-in with the wrong password using a generic error", async () => {
    const email = uniqueEmail("wrong-password");
    createdEmails.push(email);
    await signUp(email);
    await markVerified(email);

    const res = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: "TotallyWrongPassword!" });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("gives the same generic error for a non-existent email (anti-enumeration)", async () => {
    const res = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email: uniqueEmail("never-signed-up"), password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("INVALID_EMAIL_OR_PASSWORD");
  });

  it("revokes the session server-side on logout", async () => {
    const email = uniqueEmail("logout");
    createdEmails.push(email);
    await signUp(email);
    await markVerified(email);

    const signIn = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: PASSWORD });
    const cookie = signIn.headers["set-cookie"];

    const before = await request(app)
      .get("/api/auth/get-session")
      .set("Cookie", cookie);
    expect(before.body).not.toBeNull();

    await request(app)
      .post("/api/auth/sign-out")
      .set("Origin", ORIGIN)
      .set("Cookie", cookie);

    const after = await request(app)
      .get("/api/auth/get-session")
      .set("Cookie", cookie);
    expect(after.body).toBeNull();
  });

  it("revokes existing sessions and rotates the password on reset", async () => {
    const email = uniqueEmail("reset-revoke");
    createdEmails.push(email);
    await signUp(email);
    await markVerified(email);

    const signIn = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: PASSWORD });
    const cookie = signIn.headers["set-cookie"];

    await request(app)
      .post("/api/auth/request-password-reset")
      .set("Origin", ORIGIN)
      .send({ email, redirectTo: `${ORIGIN}/reset-password` });

    const verification = await db.verification.findFirst({
      where: { identifier: { startsWith: "reset-password:" } },
      orderBy: { createdAt: "desc" },
    });
    const token = verification!.identifier.replace("reset-password:", "");

    const newPassword = "BrandNewPassword456!";
    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .set("Origin", ORIGIN)
      .send({ newPassword, token });
    expect(resetRes.status).toBe(200);

    const staleSession = await request(app)
      .get("/api/auth/get-session")
      .set("Cookie", cookie);
    expect(staleSession.body).toBeNull();

    const oldPasswordLogin = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: PASSWORD });
    expect(oldPasswordLogin.status).toBe(401);

    const newPasswordLogin = await request(app)
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .send({ email, password: newPassword });
    expect(newPasswordLogin.status).toBe(200);
  });
});
