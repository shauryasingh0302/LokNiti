# LokNiti FastAPI backend

The backend is organized by API routes, schemas, services, and a repository layer so MongoDB, Redis, object storage, Bhashini, and other integrations can be added without rewriting the public API.

## Included APIs

- Citizen challenge intake and status tracking
- AI-processing simulation: category, priority, confidence, and duplicate match
- Academic project creation and lifecycle stages
- Milestone verification and funding-tranche tracking
- Panchayat/ULB deployment verification
- Public impact scorecard and government dashboard
- OpenAPI documentation and health/readiness checks

## Supabase database

Configure `backend/.env`, install dependencies, and initialize the schema once:

```bash
python -m scripts.init_db
```

FastAPI then persists challenges, projects, milestones, users, media metadata,
industry contributions, deployment evidence, notifications, messages, and
immutable audit events in Supabase PostgreSQL. Tables deny direct `anon` and
`authenticated` access; browser clients use FastAPI instead.
