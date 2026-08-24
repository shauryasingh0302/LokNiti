import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@repo/database": path.resolve(
        __dirname,
        "../../packages/database/src/index.ts", // @repo / database's published entry point is its prebuilt dist/(plain CJS). Vite's SSR module graph mishandles that combination for npm-workspace-symlinked packages ("exports is not defined"). Point straight at the TS source instead, so Vite transforms it through the same pipeline as the rest of the test run.
      ),
    },
  },
  test: {
    setupFiles: ["./src/tests/helpers/setup.ts"],
    testTimeout: 20000,
    hookTimeout: 20000,
    fileParallelism: false, // Tests share one Postgres database and mutate global auth config (rate limiting), so files must not run concurrently against it.
  },
});
