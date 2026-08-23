/** @type {import("eslint").Linter.Config} */
module.exports = {
	extends: ["@repo/eslint-config/next.js"],
	parser: "@typescript-eslint/parser",
	parserOptions: {
		project: true,
	},
	// Typed linting requires parserOptions.project to include every linted
	// file; tsconfig.json's `include` only covers .ts/.tsx (plus a couple
	// named files), so this plain-JS config file can't be typed-linted
	// without also pulling it into the Next.js build's type scope.
	ignorePatterns: ["postcss.config.js"],
};
