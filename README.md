# CollabX (LokNiti)

A Turborepo monorepo containing a Next.js frontend, an Express API, and a shared Prisma/PostgreSQL data layer, with a full authentication system already wired up via [better-auth](https://www.better-auth.com/).

The repository name on disk is `LokNiti`; the app itself, Docker container, and package names all use `collabx` / `CollabX`. `documents/PRD.md` describes the longer-term product vision (a civic issue-reporting platform); the code currently implements the foundation for that — auth, database schema, and app shell — not the issue-feed features yet.

## What's implemented

- **Auth** — email/password sign-up with required email verification, password reset, Google/GitHub OAuth (optional, only registered when credentials are configured), session management, and account linking, all via `better-auth` backed by Prisma.
- **API** (`apps/api`) — Express 5 server exposing `/api/health` and mounting better-auth's handler at `/api/auth/*`. Structured logging with Pino.
- **Web** (`apps/web`) — Next.js 14 App Router site with a marketing landing page, auth pages (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`), and a session-gated `/workspace` route.
- **Database** (`packages/database`) — Prisma 7 schema (`User`, `Session`, `Account`, `Verification`) on PostgreSQL (pgvector image), with a driver adapter (`@prisma/adapter-pg`), migrations, and a seed script.
- **Shared UI** (`packages/ui`) — shadcn/ui-style component library (Radix + Tailwind CSS v4) consumed by `apps/web`.

## Repository structure

```
apps/
  web/                  # Next.js 14 frontend (App Router)
  api/                  # Express 5 API server

packages/
  auth/                 # better-auth client shared with apps/web
  database/             # Prisma schema, migrations, generated client, seed script
  ui/                   # Shared shadcn/ui-style component library
  config-eslint/        # Shared ESLint presets (library.js, next.js)
  config-tailwind/      # Shared Tailwind v4 / PostCSS config
  config-typescript/    # Shared tsconfig presets (base, nextjs, node, react-library)

documents/               # Product docs (PRD, idea pitch, execution plan) — not code
docker-compose.yml        # Local PostgreSQL (pgvector/pgvector:pg17)
turbo.json                 # Turborepo task pipeline
```

| Workspace | Package name | Responsible for |
| --- | --- | --- |
| `apps/web` | `web` | Frontend: landing page, auth UI, `/workspace` |
| `apps/api` | `api` | Express API, better-auth server, health check |
| `packages/auth` | `@repo/auth` | `better-auth/react` client, shared by web pages |
| `packages/database` | `@repo/database` | Prisma client, schema, migrations, seed |
| `packages/ui` | `@repo/ui` | Shared React components (`@repo/ui/components/*`) |
| `packages/config-eslint` | `@repo/eslint-config` | ESLint config presets |
| `packages/config-tailwind` | `@repo/tailwind-config` | Tailwind/PostCSS presets |
| `packages/config-typescript` | `@repo/typescript-config` | `tsconfig.json` presets |

## Prerequisites

Determined from `package.json`, `.env.example`, and `docker-compose.yml` — don't substitute other versions without checking:

- **Node.js** `>= 18` (`engines.node` in root `package.json`)
- **npm** — the repo pins `packageManager: npm@11.4.2`; use that version (via `corepack` or `nvm`) to avoid lockfile drift
- **Docker** + **Docker Compose** — for local PostgreSQL (there is no other supported way to run Postgres locally documented in this repo)
- No Redis, message queue, or other external service is required

## Installation

```sh
git clone <repository-url>
cd LokNiti
npm install
```

This installs and links all workspaces under `apps/*` and `packages/*` (npm workspaces).

## Environment setup

There is **no single root `.env`** that the app reads. Each piece of the stack loads its own `.env` file from its own directory:

| File | Loaded by | Purpose |
| --- | --- | --- |
| `packages/database/.env` | Prisma CLI (`prisma.config.ts`) and `@repo/database`'s client/seed scripts | Migrations, client generation, seeding, Prisma Studio |
| `apps/api/.env` | `apps/api/src/env.ts` (`dotenv`) at server startup | API runtime — DB, auth secret, OAuth, email, CORS/origin URLs |
| `apps/web` | *(none needed)* | `apps/web/.env.example` is intentionally empty — the app falls back to `http://localhost:4000` / `:3000` defaults in dev |

Root-level `.env.example` is a **combined reference** of every variable used somewhere in the monorepo — copy the relevant subset into the two files above, it is not read directly by any process.

```sh
cp packages/database/.env.example packages/database/.env
cp apps/api/.env.example apps/api/.env
```

### Variable reference

| Variable | Required | Default | Client/server | Used by |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | Server | `@repo/database`, `apps/api` — PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Effectively yes | — | Server | `apps/api` — session/token signing. **Throws on boot if unset and `NODE_ENV=production`**; only warns in dev. Generate with `openssl rand -base64 32` |
| `PORT` | No | `4000` | Server | `apps/api` — HTTP port |
| `NODE_ENV` | No | `development` | Server | `apps/api`, `@repo/database` — enables Prisma query logging and pretty logs in dev, stricter checks in production |
| `LOG_LEVEL` | No | `info` | Server | `apps/api`, `@repo/database` — Pino log level |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:4000` | **Public** (client + server) | `packages/auth` (browser auth client base URL) and `apps/api` (self-reference for better-auth `baseURL`) |
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3000` | **Public** | `apps/api` — CORS `origin` and better-auth `trustedOrigins` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | — | Server | `apps/api` — Google OAuth. Provider is only registered when both are set; get from the [Google Cloud Console](https://console.cloud.google.com/) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No | — | Server | `apps/api` — GitHub OAuth. Only registered when both are set; get from [GitHub OAuth Apps](https://github.com/settings/developers) |
| `RESEND_API_KEY` | No | — | Server | `apps/api` — sending verification/reset emails via [Resend](https://resend.com/). Without it, emails are skipped and a warning is logged instead of failing |
| `RESEND_FROM_EMAIL` | No | `onboarding@resend.dev` | Server | `apps/api` — "from" address for outgoing email |

> The root `.env.example` also lists `BETTER_AUTH_URL`. No code in this repo currently reads it — leave it out or ignore it rather than debugging around it.

For local development you can leave every OAuth/email variable unset: sign-up/sign-in with email+password still works, and skipped emails just get logged.

## Database setup

PostgreSQL runs via Docker using the `pgvector/pgvector:pg17` image (the schema declares the `postgresqlExtensions` preview feature, so don't swap in a plain `postgres` image without adding the extension yourself).

```sh
# Start Postgres (container: collab-editor-db, port 5432, db: collab-editor)
docker compose up -d

# Generate the Prisma client (outputs to packages/database/src/generated/prisma)
npm run db:generate

# Apply migrations in development (creates the DB schema)
npm run db:migrate:dev

# Optional: seed two sample users (jack@example.com, bob@example.com)
npm run db:seed
```

All `db:*` root scripts run via `turbo run db:*`, which executes the matching script in `packages/database` (the only workspace that defines them) with that package's own `.env`.

Other useful database commands (run from `packages/database`, or with `-w @repo/database` from the root):

```sh
npm run db:push -w @repo/database      # push schema without creating a migration file
npm run db:migrate:deploy -w @repo/database   # apply existing migrations (production/CI)
npm run studio -w @repo/database       # open Prisma Studio
npm run test:db -w @repo/database      # sanity-check the DB connection
```

There is no scripted "reset" command; to reset locally, drop and recreate the container volume (`docker compose down -v && docker compose up -d`) and re-run `db:migrate:dev`.

## Running the project

```sh
npm run dev
```

This runs Turborepo's `dev` task, which first runs `^build` and `^db:generate` for everything the apps depend on — this builds `@repo/database` (`apps/web`'s webpack config aliases `@repo/database` to its compiled `dist/index.js`, not the source) and `@repo/auth`, and generates the Prisma client — then starts both apps in persistent watch mode:

| App | URL |
| --- | --- |
| `web` | http://localhost:3000 |
| `api` | http://localhost:4000 |

Run a single app:

```sh
npm run dev -w web
npm run dev -w api
```

`turbo.json` defines these tasks: `build`, `dev`, `lint`, `db:generate`, `db:migrate:dev`, `db:migrate:deploy`, `db:push`, `db:seed`. Turbo only runs a task in workspaces that actually define the matching npm script — e.g. `lint` currently only exists in `web`, `@repo/ui`, and `@repo/database`; `api` has no `lint` script.

## Build and verification

```sh
# Type-check (no root aggregator script — run per workspace)
npm run check-types -w api
npm run check-types -w @repo/ui
npm run type-check -w @repo/auth

# Lint (workspaces with a lint script: web, @repo/ui, @repo/database)
npm run lint

# Format *.ts, *.tsx, *.md across the repo
npm run format

# Tests — only apps/api has a test suite (Vitest + Supertest)
npm run test -w api

# Production build (all workspaces, via turbo)
npm run build
```

`apps/web` has no `check-types` script; its types are checked as part of `next build`.

### Running API tests

The API test suite (`apps/api/src/__tests__/auth.test.ts`) hits a **real** Postgres database through better-auth — it is not mocked. Before running it:

1. Create a separate test database (see the comment in `auth.test.ts`):
   ```sh
   npx prisma db push --url postgresql://postgres:postgres@localhost:5432/collab-editor-test
   ```
   (run from `packages/database`, with the Docker Postgres container already up)
2. Create `apps/api/.env.test` with at least:
   ```sh
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/collab-editor-test
   NODE_ENV=test
   BETTER_AUTH_SECRET=test-secret
   ```
3. Run `npm run test -w api`.

Tests run with `fileParallelism: false` (vitest.config.ts) because they share one database and mutate global auth rate-limit state — don't try to parallelize them.

## Troubleshooting

- **`BETTER_AUTH_SECRET is not set` warning on API start** — expected in dev if you skipped it; sign-up/sign-in still work, but set a real value (`openssl rand -base64 32`) in `apps/api/.env` before anything resembling production.
- **API crashes/throws on boot with a missing-secret error** — you have `NODE_ENV=production` without `BETTER_AUTH_SECRET` set; the check is intentionally fatal in production.
- **`docker compose up -d` database name mismatch** — the compose file creates a database named `collab-editor`, matching `apps/api/.env.example` and `packages/database/.env.example`. The root `.env.example`, however, uses `collab_editor` (underscore). Use the hyphenated `collab-editor` from the per-package examples, or your connection will fail with "database does not exist".
- **OAuth sign-in button does nothing / errors** — Google/GitHub sign-in only appears if the corresponding client ID *and* secret are both set in `apps/api/.env`; partial config is treated as "not configured".
- **No emails arrive locally** — expected without `RESEND_API_KEY`; check the API logs for a `"skipping verification email"` / `"skipping password reset email"` warning, which includes the verification/reset URL in non-production so you can complete the flow manually.
- **`@repo/database` import errors in `apps/web` or `apps/api`** — run `npm run db:generate` first; the Prisma client is generated into `packages/database/src/generated/prisma`, which is gitignored and won't exist on a fresh clone.
- **`apps/web` shows stale/missing `@repo/database` exports after editing that package** — `next.config.mjs` aliases `@repo/database` to its **compiled** `packages/database/dist/index.js`, not the TypeScript source. Run `npm run build -w @repo/database` (or `npm run dev` from the root, which does this automatically via Turbo's `^build`) after changing that package.
- **Prisma CLI can't find `DATABASE_URL`** — Prisma commands read `packages/database/.env`, not `apps/api/.env` or the repo root. If you only set one, set the other too — they intentionally are not shared automatically.
- **CORS errors from the frontend calling the API** — the API's CORS `origin` comes from `NEXT_PUBLIC_APP_URL` (default `http://localhost:3000`). If you run the web app on a different port, update `apps/api/.env` to match.
- **`npm run <script>` "workspace not found"** — workspace names are `web` and `api` (not `apps/web`/`apps/api`), and packages use their scoped name, e.g. `-w @repo/database`, `-w @repo/ui`.

## Deployment notes

- **Web** — deploy `apps/web` to any Next.js host. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL` to the real production URLs at build time — the `localhost` fallbacks are dev-only.
- **API** — `npm run build -w api` then `npm run start -w api` (runs compiled `dist/server.js`). Requires `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `NODE_ENV=production` set; `BETTER_AUTH_SECRET` missing will throw at startup by design.
- **Database** — run `npm run db:migrate:deploy -w @repo/database` against the production `DATABASE_URL` before starting the API.
- `@repo/database` and `@repo/auth` must be built (`npm run build`, or Turbo does this automatically via `dev`/`build`'s `^build` dependency) before apps that consume them.
- There is no CI configuration (`.github/workflows`) in this repository yet — lint/type-check/test are local-only gates for now.
