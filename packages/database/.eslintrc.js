/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ["@repo/eslint-config/library.js"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: true,
  },
  // Typed linting requires parserOptions.project to include every linted
  // file. tsconfig.json only covers src/**/*.ts (and explicitly excludes
  // src/test), so these dev-tooling/script files can't be typed-linted
  // without also changing what actually gets built.
  ignorePatterns: ["prisma.config.ts", "tsup.config.ts", "src/test/"],
  rules: {
    "turbo/no-undeclared-env-vars": [
      "error",
      {
        allowList: ["NODE_ENV"],
      },
    ],
  },
};
