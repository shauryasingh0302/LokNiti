import path from "node:path";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// dotenv resolves a relative `path` against process.cwd(), not against this
// file's location — resolve against __dirname so this works regardless of
// which directory Prisma/turbo invokes this config from.
config({ path: path.resolve(__dirname, ".env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
