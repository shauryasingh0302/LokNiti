const { resolve } = require("node:path");

const project = resolve(process.cwd(), "tsconfig.json");

/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ["eslint:recommended", "prettier", "turbo"],
  plugins: ["only-warn", "@typescript-eslint"],
  globals: {
    React: true,
    JSX: true,
  },
  env: {
    node: true,
    browser: true,
    es2021: true,
  },
  settings: {
    "import/resolver": {
      typescript: {
        project,
      },
    },
  },
  rules: {
    // Base no-unused-vars doesn't understand TS type-only positions (e.g.
    // named parameters in a function type) and flags them as unused. The
    // typescript-eslint version is type-aware and doesn't false-positive
    // on those, while still catching real unused bindings.
    "no-unused-vars": "off",
    // ignoreRestSiblings: don't flag a destructured prop (e.g. `children`)
    // whose only purpose is to be excluded from a captured `...rest`.
    "@typescript-eslint/no-unused-vars": [
      "warn",
      { ignoreRestSiblings: true },
    ],
  },
  ignorePatterns: [
    // Ignore dotfiles
    ".*.js",
    "node_modules/",
    "dist/",
  ],
  overrides: [
    {
      files: ["*.js?(x)", "*.ts?(x)"],
    },
  ],
};
