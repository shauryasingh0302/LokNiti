# Contributing to CollabX (LokNiti)

This guide covers how to work inside this Turborepo. For first-time setup (install, `.env`, database), see [README.md](./README.md) first — this file assumes you already have `npm run dev` working.

## Development workflow

1. Clone the repo and install (see README for full setup).
2. Create a branch off `main` for your change — don't commit directly to `main`.
   ```sh
   git checkout -b feat/<short-name>
   # or
   git checkout -b fix/<short-name>
   ```
3. Make your changes in the relevant workspace(s).
4. Run the checks relevant to what you touched (see [Testing expectations](#testing-expectations) and [Code quality](#code-quality)).
5. Commit your changes (see [Commit conventions](#commit-conventions)).
6. Push the branch and open a pull request.
   ```sh
   git push -u origin feat/<short-name>
   ```

There is no CI pipeline configured in this repository yet (no `.github/workflows`), so the checks below are the only gate before merge — run them locally.

## Branch naming

Use a `<type>/<short-description>` format:

- `feat/*` — new functionality
- `fix/*` — bug fixes
- `refactor/*` — code changes with no behavior change
- `docs/*` — documentation only
- `chore/*` — tooling, dependencies, config

## Commit conventions

This repository does **not** enforce Conventional Commits — there's no `commitlint`/`husky` setup, and the existing history (`required markdowns added`, `Idea Documentation added`) isn't prefixed. Write clear, imperative, present-tense messages describing what changed:

```
Add password reset flow to auth API
Fix CORS origin fallback in apps/api
```

If you personally prefer Conventional Commits style (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`) that's fine too — just be consistent within your own PR. Don't mix an unrelated refactor into a `fix` commit.

## Pull request guidelines

A good PR includes:

- **Clear title** describing the change
- **What changed** and **why** — link the relevant part of `documents/PRD.md` if the change is product-driven
- **Testing performed** — which commands you ran (`npm run test -w api`, manual click-through, etc.)
- **Screenshots** for any UI change in `apps/web` or `packages/ui`
- **Migration/config notes** — call out new environment variables, new Prisma migrations, or new `packages/*` dependencies added

## Turborepo development guidelines

- **Apps** (`apps/web`, `apps/api`) are deployable units — put app-specific pages, routes, and business logic here, not in `packages/*`.
- **Shared packages** (`packages/ui`, `packages/database`, `packages/auth`, `packages/config-*`) hold anything consumed by more than one app. If you find yourself copy-pasting a component or util between `apps/web` and a future app, it belongs in `packages/ui` or a new package, not duplicated.
- Workspace packages depend on each other via `"@repo/x": "*"` in `package.json` (see `apps/web/package.json` for an example depending on `@repo/auth`, `@repo/database`, `@repo/ui`) — npm workspaces symlinks these locally, no publishing involved.
- Run a task across the whole repo with the root scripts (`npm run dev`, `npm run build`, `npm run lint`), which delegate to `turbo run <task>`.
- Run a task for one workspace with `-w`:
  ```sh
  npm run dev -w web
  npm run build -w api
  npm run test -w api
  npm run studio -w @repo/database
  ```
  or via turbo's filter flag: `npx turbo run build --filter=web`.
- `turbo.json` only defines: `build`, `dev`, `lint`, `db:generate`, `db:migrate:dev`, `db:migrate:deploy`, `db:push`, `db:seed`. A script that exists in a workspace's `package.json` but isn't one of these (e.g. `test`, `check-types`, `type-check`, `studio`, `format`) still runs fine with `npm run <script> -w <workspace>` — it just won't get Turbo's caching/orchestration unless you invoke it via `npx turbo run <script>`.
- **When a change requires rebuilding another package**: if you edit `packages/database` (schema or client code), run `npm run db:generate` so the Prisma client in `packages/database/src/generated/prisma` reflects your change, **and** `npm run build -w @repo/database` — `apps/web`'s `next.config.mjs` webpack alias points `@repo/database` at its compiled `dist/index.js`, not the source, so a stale `dist/` means stale types/behavior in `apps/web` even after `db:generate`. `npm run dev` from the root does both automatically via Turbo's `^build`/`^db:generate`; only worry about this if you're running `apps/web` standalone with `-w web`. If you edit `packages/auth` or `packages/ui` source, `apps/web`'s dev server (via Next.js/webpack) picks it up on save directly from source — no manual build needed in dev, but `npm run build` (root) must succeed before merging since `dev`/`build` depend on `^build` for those packages.

## Adding a new package/app

- New apps go in `apps/<name>/` with their own `package.json` (name matches the directory, e.g. `"name": "web"`).
- New shared code goes in `packages/<name>/` with a scoped package name, `"name": "@repo/<name>"`, following the pattern in `packages/auth` or `packages/ui`.
- Add the workspace's real scripts (`dev`, `build`, `lint`, etc.) to `turbo.json`'s `tasks` if they need Turbo orchestration/caching — a script left out of `turbo.json` still runs, just without Turbo's dependency graph or cache.
- Reuse `@repo/typescript-config` (`base.json`, `nextjs.json`, `node.json`, or `react-library.json`) for `tsconfig.json` instead of writing one from scratch.
- If the package needs linting, add `@repo/eslint-config` as a dev dependency and a `lint` script, matching `packages/ui`'s `package.json`.

## Database changes

The schema lives in `packages/database/prisma/schema.prisma` and is the single source of truth (`User`, `Session`, `Account`, `Verification` models today).

1. Edit `schema.prisma`.
2. Create a migration:
   ```sh
   npm run db:migrate:dev -w @repo/database
   ```
   This creates a new folder under `packages/database/prisma/migrations/` — commit it. Don't hand-edit files inside `prisma/migrations/*` after they've been applied; add a new migration instead.
3. Regenerate the client (usually automatic via `db:migrate:dev`, but explicit if you only changed generation config):
   ```sh
   npm run db:generate -w @repo/database
   ```
4. If your change affects auth data (`User`/`Session`/`Account`/`Verification`), also update the test database so `apps/api`'s test suite stays green:
   ```sh
   npx prisma db push --url postgresql://postgres:postgres@localhost:5432/collab-editor-test
   ```
   (run from `packages/database`)
5. Run `npm run test -w api` and manually exercise the affected auth flow (sign-up, sign-in, reset, etc.) through `apps/web`.

Never commit `packages/database/src/generated/prisma` — it's gitignored and regenerated by `db:generate`.

## Testing expectations

- **Changes to `apps/api` auth/routing logic** — require running the existing Vitest suite (`npm run test -w api`) against a real database; add new test cases in `apps/api/src/__tests__/` following the existing pattern (unique emails per test, cleanup in `afterAll`). See [README.md's testing section](./README.md#running-api-tests) for the one-time test-DB setup.
- **Schema changes** — require a migration (see above) plus running the API test suite, since better-auth's Prisma adapter depends on the exact schema shape (e.g. the `issuer` column on `Account`).
- **UI changes in `apps/web` or `packages/ui`** — there is no component test suite; verify manually by running `npm run dev` and clicking through the affected page(s). Include a screenshot in the PR.
- Nothing currently requires end-to-end/browser automation tests — none are set up in this repo.

## Code quality

Before opening a PR, run whatever applies to the workspaces you touched:

```sh
npm run lint                       # web, @repo/ui, @repo/database (only workspaces with a lint script)
npm run format                     # Prettier over **/*.{ts,tsx,md}
npm run check-types -w api         # apps/api
npm run check-types -w @repo/ui    # packages/ui
npm run type-check -w @repo/auth   # packages/auth
npm run build                      # full build, catches cross-package type errors
```

Notes:

- `apps/api` has no `lint` script — its code quality gate is `check-types` + the test suite.
- `apps/web` has no `check-types` script — its types are checked as part of `next build` (run `npm run build -w web` if you want to check it without a full root build).
- There's no `.prettierrc` — Prettier runs with its defaults.
- ESLint configs are all legacy-format `.eslintrc.js` files (`apps/web`, `packages/ui`, `packages/database`) extending presets from `@repo/eslint-config`; don't add ad hoc ESLint rules per-file without a reason.

## Common mistakes

- **Running a workspace script from the repo root without `-w`** — `npm run dev` (no flag) starts *both* apps via Turbo; if you only meant to run `apps/api`, use `npm run dev -w api`.
- **Editing `packages/database` and forgetting `db:generate`** — the Prisma client in `src/generated/prisma` won't reflect your schema change until you regenerate it, and TypeScript errors elsewhere will look unrelated to your actual change.
- **Missing `apps/api/.env` or `packages/database/.env`** — these are two separate files, not shared automatically; the API and the Prisma CLI each load their own. A missing `DATABASE_URL` in one but not the other is a common source of "works from one command, not the other."
- **Assuming `apps/web` needs a `.env`** — it doesn't for local dev (`apps/web/.env.example` is empty); don't invent one unless you're adding a genuinely new `NEXT_PUBLIC_*` variable.
- **Hand-editing files under `packages/database/prisma/migrations/`** — once a migration has been applied anywhere, edit the schema and create a new migration instead of modifying history.
- **Putting shared UI or logic inside `apps/web`** — if it's reusable, it belongs in `packages/ui` (components) so a future second app can use it too.
- **Forgetting the API's OAuth providers are opt-in** — if you're testing Google/GitHub login, both the client ID *and* secret must be set in `apps/api/.env`, or the provider silently won't appear.
- **Running `npm run test` from the root** — there's no root `test` script; use `npm run test -w api` (the only workspace with tests).
