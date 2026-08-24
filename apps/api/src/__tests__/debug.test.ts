import { describe, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { createTestUser } from "../tests/helpers/auth";

describe("debug auth test", () => {
  it("checks if generated user authenticates", async () => {
    const user = await createTestUser("faculty");
    console.log("Cookie:", user.cookie);
    console.log("Token:", user.token);
    
    let res = await request(app)
      .get("/api/dashboard/government")
      .set("Cookie", user.cookie);
      
    console.log("STATUS COOKIE:", res.status);
    console.log("BODY COOKIE:", res.body);

    res = await request(app)
      .get("/api/dashboard/government")
      .set("Authorization", "Bearer " + user.token);
      
    console.log("STATUS BEARER:", res.status);
  });
});
