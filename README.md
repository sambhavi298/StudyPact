# StudyPact

A social accountability layer for academic planning. See `docs/` for the
full product and architecture plan.

## Repo structure

```
apps/
  api/              Express + TypeScript backend
  web/               React frontend (placeholder -- not built yet)
packages/
  shared-types/      Types shared between api and web (placeholder -- not built yet)
docs/                Product, architecture, and planning documents
```

## Local development

Prerequisites: Node 20+, Docker.

```bash
npm install
docker compose up -d postgres
npm run dev:api
```

API will serve `GET /health/live` and `GET /health/ready` on the port set
in `apps/api/.env` (copy from `apps/api/.env.example`).

`/health/ready` checks real PostgreSQL connectivity through Prisma, added in
M2. PostgreSQL must be running before starting the API or running the test
suite:

```bash
docker compose up -d postgres

## Status

M2 complete.

Completed work includes:

- npm-workspaces monorepo
- Express 5 and TypeScript API scaffold
- Docker Compose PostgreSQL environment
- GitHub Actions CI
- `/health/live` liveness endpoint
- Prisma-backed `/health/ready` endpoint
- Prisma ORM configuration
- Better Auth database models for users, sessions, accounts, and verification
- Baseline Prisma migration
- PostgreSQL integration tests

The React frontend remains a placeholder, and application features have not
yet been implemented.

See `docs/roadmap.md` for the full milestone list.
