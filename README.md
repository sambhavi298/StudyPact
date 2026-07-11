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

`docker compose up -d postgres` is scaffolded now so it's in place for M2
(Prisma), not because M1 needs it. Nothing in the API queries Postgres
yet: `/health/ready` currently just confirms the app finished
constructing, and the M1 test suite (`npm test`) has zero dependency on
the database -- it never boots a real server or loads `DATABASE_URL`, it
only imports the Express app object directly (see
`apps/api/src/app.ts` vs `apps/api/src/server.ts`).

`DATABASE_URL` is still required by `apps/api/src/config/env.ts` when the
server actually starts (`npm run dev:api` / production), since that's
real boot-time validation for a variable M2 will need imminently -- it's
just not read by anything in the request path yet.

## Status

M1 in progress -- repo setup, Docker Compose, CI, health checks.
`/health/ready` does not check Postgres connectivity yet; that's added in
M2 once Prisma is introduced. See `docs/roadmap.md` for the full
milestone list.
