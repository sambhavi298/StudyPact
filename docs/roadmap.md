# Roadmap

Milestone order per the foundational plan (v3), with the reorder from
Errata v3.1 §1 applied: email/job infrastructure must exist before auth,
since Better Auth's verification/reset callbacks need somewhere to enqueue
delivery.

- **M1 — Setup.** Repo, Docker Compose (Postgres only), CI,
  `/health/live` + `/health/ready`. _(current)_
- **M2 — Schema.** `npx auth@latest generate` for Better Auth's
  user/session/account/verification tables, Prisma Migrate baseline.
- **M3 — Jobs + email.** Postgres-backed job table (`FOR UPDATE SKIP
LOCKED` claim query), worker loop, email provider integration. Moved
  earlier per Errata v3.1 §1.
- **M4 — Auth.** Better Auth integration (Express 5, ESM,
  `/api/auth/*splat`), domain/cookie topology
  (`app.studypact.com` / `api.studypact.com`), threat-model review, full
  auth/authz test suite.
- **M5 — Subjects/tasks.**
- **M6 — Check-ins.** Immutable snapshot model, timezone/streak logic.
- **M7 — Groups.** Roles, invite-code security, join flow.
- **M8 — Audiences + moderation.** Check-in audience scoping, block/report.
- **M9 — Account deletion.** Freshness check, 7-day cancellation window,
  purge job.
- **M10 — Polish + deploy.**

Full detail for each milestone: see `docs/foundational-plan.md`, the
canonical source (v3 + Errata v3.1). This roadmap is a summary; if the two
ever disagree, the plan doc wins.
