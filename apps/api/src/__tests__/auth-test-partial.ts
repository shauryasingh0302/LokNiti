import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../app";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "Password123!";

function uniqueEmail(label: string) {
  return \	est-\-\-\@example.com\;
}

async function signUp(email: string, name = "Test User", password = PASSWORD) {
  const res = await request(app)
    .post("/api/auth/sign-up/email")
    .set("Origin", ORIGIN)
    .send({ name, email, password });
  if (res.status === 500) {
    console.error(res.body);
  }
  return res;
}
