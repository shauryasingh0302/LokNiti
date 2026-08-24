import request from "supertest";
import { app } from "../../app";
import db from "@repo/database";

export async function createTestUser(role = "citizen", suffix = Math.random().toString(36).substring(7)) {
  const email = 'test-' + suffix + '@example.com';
  const password = "Password123!";
  const name = 'Test ' + suffix;

  // 1. Sign up
  let res = await request(app)
    .post("/api/auth/sign-up/email")
    .send({ email, password, name });
    
  if (res.status !== 200) {
    throw new Error("Failed to create test user: " + JSON.stringify(res.body));
  }
  
  // 2. Mark verified and update role
  const user = await db.user.update({
    where: { email },
    data: { role, emailVerified: true }
  });

  // 3. Sign in to get cookie and token
  res = await request(app)
    .post("/api/auth/sign-in/email")
    .send({ email, password });
    
  if (res.status !== 200) {
    throw new Error("Failed to sign in test user: " + JSON.stringify(res.body));
  }

  const token = res.body.token;
  const setCookieHeader = res.headers["set-cookie"];
  let cookie = "";
  
  if (setCookieHeader && setCookieHeader.length > 0) {
    cookie = setCookieHeader.find((c: string) => c.startsWith("better-auth.session_token="));
    if (cookie) {
      cookie = cookie.split(';')[0];
    }
  }
  
  if (!cookie) {
    throw new Error("No cookie returned on sign-in!");
  }
  
  return { user, session: { token }, token, cookie };
}
