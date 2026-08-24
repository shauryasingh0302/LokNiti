We need to migrate this repository into ONE clean Turborepo implementation.

IMPORTANT: Do not simply delete frontend/ and backend/. They contain the more complete existing LokNiti implementation.

CURRENT STATE

apps/web/
- Existing Next.js Turborepo application
- Contains authentication, workspace shell and landing-page template
- This is currently the canonical Turborepo frontend shell

apps/api/
- Existing TypeScript/Node API shell
- Currently contains mostly health/auth functionality
- This is currently the canonical Turborepo API shell

frontend/
- Older but complete Next.js frontend implementation
- Contains additional application functionality/assets/configuration

backend/
- Older but much more complete FastAPI + SQLAlchemy backend
- Contains LokNiti business functionality:
  - challenges
  - dashboard
  - funding
  - governance
  - marketplace
  - projects
  - workspaces
  - notifications
  - verification
  - reviews
  - schemes
  - incubation
  - media
  - etc.

packages/database/
- Existing Prisma/PostgreSQL database package
- This should become the canonical database layer for the final Turborepo.

GOAL

Create ONE working Turborepo application:

apps/
├── web/                 # complete LokNiti frontend
└── api/                 # complete LokNiti backend

packages/
├── database/
├── auth/
├── ui/
├── config-eslint/
├── config-tailwind/
└── config-typescript/

Do NOT maintain duplicate frontend/backend implementations.

--------------------------------------------------
1. FIRST AUDIT — DO NOT MODIFY YET
--------------------------------------------------

Before changing files, inspect the entire repository and create a migration map.

Analyze:

frontend/
apps/web/

and:

backend/
apps/api/

Also analyze:

packages/database/
packages/auth/

Compare:

- routes
- components
- business logic
- authentication
- database access
- environment variables
- dependencies
- configuration
- API contracts
- tests
- middleware
- scripts

Determine which functionality exists only in the legacy implementation and must be migrated.

Do not assume apps/web or apps/api is more complete.

--------------------------------------------------
2. FRONTEND MIGRATION
--------------------------------------------------

The final frontend must live in:

apps/web/

Merge the useful implementation from:

frontend/

into:

apps/web/

Preserve existing apps/web functionality such as:

- authentication pages
- workspace
- middleware
- layouts
- existing auth flow

Also migrate any useful functionality/assets/styles/routes from frontend/.

Do NOT blindly overwrite apps/web.

Resolve conflicts intentionally.

Preserve all existing frontend behavior.

Update:

- imports
- path aliases
- environment variables
- Next.js configuration
- TypeScript configuration
- dependencies
- scripts

After migration there must be no active dependency on:

frontend/

--------------------------------------------------
3. BACKEND MIGRATION — VERY IMPORTANT
--------------------------------------------------

backend/ is FastAPI + SQLAlchemy/Python.

apps/api is TypeScript/Node.

DO NOT simply copy Python files into apps/api/src.

The final project should use the existing TypeScript Turborepo API architecture.

Therefore, PORT the business functionality from backend/ into apps/api.

Map the architecture appropriately.

For example:

FastAPI routes
→ TypeScript routes/controllers

FastAPI services
→ TypeScript services

Pydantic schemas
→ Zod/TypeScript schemas where appropriate

SQLAlchemy repositories
→ Prisma/database repositories

FastAPI dependency injection
→ appropriate TypeScript service/dependency architecture

Python authentication
→ existing authentication implementation/packages/auth where appropriate

Do not blindly translate line-by-line.

Preserve BUSINESS BEHAVIOR and API contracts.

Migrate all meaningful functionality including:

- auth
- challenges
- dashboard
- funding
- governance
- marketplace
- projects
- workspaces
- notifications
- verification
- reviews
- schemes
- incubation
- media

Do not stop after migrating only the health endpoint.

--------------------------------------------------
4. DATABASE
--------------------------------------------------

packages/database must become the canonical database layer.

Analyze:

backend/app/db/
backend/app/repositories/
packages/database/

Determine the existing data model and required entities.

Map SQLAlchemy models/repository behavior to the existing Prisma schema.

Do not lose functionality.

Do not delete migrations blindly.

Do not run:

prisma migrate reset
DROP DATABASE
docker volume deletion

unless explicitly required and safe.

Preserve existing data.

Make apps/api use:

@repo/database

where appropriate.

Avoid maintaining two independent database implementations.

--------------------------------------------------
5. AUTH
--------------------------------------------------

There are currently authentication implementations in multiple places.

Audit:

apps/api/src/lib/auth.ts
packages/auth/
backend/app/services/auth.py
backend/app/api/routes/auth.py
apps/web authentication routes

Choose ONE canonical auth architecture compatible with the final Turborepo.

Preserve:

- login
- signup
- session handling
- email verification
- password reset
- OAuth if already implemented

Do not break existing frontend auth flows.

--------------------------------------------------
6. API CONTRACT
--------------------------------------------------

Before replacing the FastAPI backend, identify its existing API routes and behavior.

Document:

METHOD
PATH
REQUEST
RESPONSE
AUTH REQUIREMENT

Then implement equivalent endpoints in apps/api.

Do not arbitrarily rename routes unless necessary.

If routes must change, update the frontend API client accordingly.

--------------------------------------------------
7. DEPENDENCIES
--------------------------------------------------

Remove dependencies belonging only to the legacy applications after migration.

Use the root package manager consistently.

Do not keep:

frontend/package-lock.json
frontend/pnpm-lock.yaml
frontend/pnpm-workspace.yaml

inside the final repository.

Do not introduce pnpm if the root uses npm.

Keep app-specific dependencies inside the correct workspace.

--------------------------------------------------
8. REMOVE LEGACY APPLICATIONS
--------------------------------------------------

Only after successful migration and verification:

DELETE:

frontend/
backend/

Do not delete them before the migrated implementation has been tested.

Also remove:

.pnpm-store/

and tracked build artifacts such as:

*.tsbuildinfo

The final repository must not contain duplicate applications.

--------------------------------------------------
9. ENVIRONMENT
--------------------------------------------------

Audit all environment variables.

Create/update:

.env.example

Never commit real secrets.

Ensure:

.env
.env.local
.env.production

remain ignored.

Update all old paths and URLs.

Make frontend and API environment configuration work from their new locations.

--------------------------------------------------
10. DOCKER
--------------------------------------------------

Update docker-compose.yml for the final architecture.

Remove stale naming such as:

collab-editor
collab-editor-db

if those names belong to the old implementation.

Use consistent LokNiti naming.

Ensure PostgreSQL connectivity works from apps/api and packages/database.

--------------------------------------------------
11. TURBOREPO
--------------------------------------------------

Ensure root Turborepo correctly orchestrates:

dev
build
lint
test
typecheck

The final repository should allow:

npm install
npm run dev
npm run build
npm run lint
npm run test

without requiring the old frontend/backend directories.

--------------------------------------------------
12. VALIDATION
--------------------------------------------------

After migration:

1. Run typecheck
2. Run lint
3. Run backend tests
4. Run frontend tests if available
5. Build web
6. Build API
7. Start database
8. Start API
9. Start web
10. Verify frontend → API communication
11. Verify authentication
12. Verify database operations
13. Verify every migrated business module

If a check fails, diagnose and fix it.

Do not hide errors.

Do not claim success without actually running the checks.

--------------------------------------------------
13. FINAL STRUCTURE
--------------------------------------------------

The target should approximately be:

.
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── public/
│   │   ├── middleware.ts
│   │   └── package.json
│   │
│   └── api/
│       ├── src/
│       │   ├── routes/
│       │   ├── controllers/
│       │   ├── services/
│       │   ├── repositories/
│       │   ├── lib/
│       │   └── ...
│       └── package.json
│
├── packages/
│   ├── auth/
│   ├── database/
│   ├── ui/
│   ├── config-eslint/
│   ├── config-tailwind/
│   └── config-typescript/
│
├── documents/
├── docker-compose.yml
├── package.json
├── turbo.json
├── .gitignore
└── README.md

--------------------------------------------------
14. FINAL REPORT
--------------------------------------------------

At the end report:

- frontend functionality migrated
- backend functionality migrated
- database changes
- auth changes
- API routes migrated
- files removed
- dependencies changed
- environment changes
- Docker changes
- tests executed
- build results
- remaining issues

Also provide the final repository tree.

MOST IMPORTANT:

This is a MIGRATION, not a rewrite.

Preserve functionality first.
Improve architecture second.
Remove duplicate implementations only after successful verification.
Do not leave the repository in a half-migrated state.