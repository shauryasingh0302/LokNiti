import path from "node:path";
import fs from "node:fs";
import dotenv from "dotenv";
import { beforeAll } from "vitest";
import { pgliteInstance } from "@repo/database";

dotenv.config({ path: path.resolve(__dirname, "../../../../../.env.test") });

beforeAll(async () => {
  if (pgliteInstance) {
    const schemaPath = path.resolve(__dirname, "../../../../../packages/database/schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf-8");
    await pgliteInstance.exec(sql);
  } else {
    console.warn("pgliteInstance is not defined");
  }
});
