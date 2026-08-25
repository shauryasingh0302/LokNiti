# API (`apps/api`)

Express REST API for the CollabX monorepo. Handles HTTP routing, logging, and database access via `@repo/database`.

## Purpose

- Backend HTTP server with structured routing and middleware
- Health check and sample user endpoints
- Structured JSON logging with Pino (pretty output in development)

## Folder Structure

```
apps/api/
├── src/
│   ├── server.ts              # Entry point — loads env, starts server
│   ├── app.ts                 # Express app setup (CORS, JSON, routes)
│   ├── config/
│   │   ├── index.ts           # Port, env, log level
│   │   └── logger.ts          # Pino logger configuration
│   ├── controllers/
│   │   └── health.controller.ts
│   └── routes/
│       └── health.routes.ts
├── dist/                      # Compiled output (after build)
├── tsconfig.json
└── package.json
```

## How to Run Individually

From the repository root:

```sh
npm run dev -w api
```

Or from this directory:

```sh
cd apps/api
npm run dev
```

Production:

```sh
npm run build -w api
npm run start -w api
```

## Environment Variables

Copy the example file:

```sh
cp .env.example .env
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (same as `packages/database/.env`) |
| `PORT` | No | `4000` | HTTP port |
| `NODE_ENV` | No | `development` | Runtime environment |
| `LOG_LEVEL` | No | `info` | Pino log level (`debug`, `info`, `warn`, `error`) |
| `BETTER_AUTH_SECRET` | Yes (prod) | — | Session/token signing secret |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_APP_URL` | No | `:4000` / `:3000` | Self URL / frontend URL (CORS, better-auth trusted origin) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | — | Google OAuth (only registered if both are set) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No | — | GitHub OAuth (only registered if both are set) |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | No | — | Verification/reset emails (no-op with a warning if unset) |
| `MAX_UPLOAD_MB` | No | `25` | Max media upload size |
| `UPLOADS_DIR` | No | `uploads` | Local disk path for media storage |
| `TRANSCRIPTION_PROVIDER` | No | `none` | Audio transcription provider |
| `MEDIA_SIGNING_SECRET` | No | falls back to `BETTER_AUTH_SECRET` | Signs time-limited media access URLs |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | No | — | Funding payment links + webhook verification |
| `AI_PROVIDER` | No | `groq` | Image-analysis provider to use (only `groq` is implemented) |
| `GROQ_API_KEY` | No | — | Groq API key. Server-side only — never expose it to the browser. Analysis records `failed / not_configured` if unset |
| `GROQ_VISION_MODEL` | No | `qwen/qwen3.6-27b` | Groq vision model used for evidence analysis |
| `GROQ_BASE_URL` | No | `https://api.groq.com/openai/v1` | Groq's OpenAI-compatible API base URL |
| `GROQ_MAX_COMPLETION_TOKENS` | No | `5000` | Token budget per analysis. Covers the model's hidden reasoning tokens and counts toward Groq's per-minute limit (8k on the free tier) |
| `AI_REQUEST_TIMEOUT_MS` | No | `60000` | Per-request timeout for image analysis |

`dotenv` loads `.env` from this directory (`apps/api/`) at startup.

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start dev server with `tsx watch` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run compiled `dist/server.js` |
| `npm run check-types` | Type-check without emitting |

## Important Notes

- Routes are mounted under `/api` — health check is at `/api/health`, not `/health`.
- `@repo/database` must be built before production start (`npm run build -w @repo/database`).
- `DATABASE_URL` must be present in `apps/api/.env` at runtime because `dotenv` resolves from the API process working directory.

## Expected Ports

| Mode | Port |
| --- | --- |
| Development | `4000` |
| Production | `4000` (override with `PORT` env var) |

## API Endpoints

| Base path | Module | Source |
| --- | --- | --- |
| `/api/health` | Health check | `src/routes/health.routes.ts` |
| `/api/auth/*` | better-auth (sign-up, sign-in, OAuth, sessions, password reset) | `src/lib/auth.ts` |
| `/api/challenges` | Challenge intake, classification, duplicate detection, review queue, media | `src/routes/challenges.routes.ts` |
| `/api/media/:mediaId/file` | Signed media file download | `src/routes/media.routes.ts` |
| `/api/projects` | Project claim/lifecycle, workspace (tasks/credits/messages/prior-art), deployment OTP/verify | `src/routes/projects.routes.ts` |
| `/api/marketplace` | Industry partners and offers | `src/routes/marketplace.routes.ts` |
| `/api/funding` | Pledges, payment proof, tranches, Razorpay webhook, scheme matches | `src/routes/funding.routes.ts` |
| `/api/governance` | Notifications, incubation packages, audit trail | `src/routes/governance.routes.ts` |
| `/api/dashboard` | Public scorecard, government analytics | `src/routes/dashboard.routes.ts` |

Ported from the former `backend/` FastAPI service — see each route file for the exact endpoint list and required roles.

### Health check example

```sh
curl http://localhost:4000/api/health
```

```json
{
  "message": "Hello World!",
  "success": true,
  "status": 200
}
```

## Connections to Other Packages

| Package | Usage |
| --- | --- |
| `@repo/database` | Prisma client for database queries |
| `@repo/typescript-config` | `node.json` tsconfig preset |

## Example Database Query

```ts
import db from "@repo/database";

const users = await db.user.findMany();
```
