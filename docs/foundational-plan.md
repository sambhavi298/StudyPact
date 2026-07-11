# StudyPact — Foundational Plan v3 (Canonical)

This document replaces `01-foundational-plan.md` and
`02-foundational-plan-v2.md` in full. Those two are obsolete — implement
from this file only. Better Auth claims below were verified directly
against its current docs (session-management, database, security, Express
integration pages) rather than assumed; sources are listed at the end.

## 1. Product idea & problem statement

StudyPact: a social accountability layer for academic planning. Core loop:
plan → do → report → social visibility → repeat. The differentiator is
that a check-in is seen by people who'll notice if it's skipped — remove
that and it's a generic to-do app. Problem being solved: students build
study plans but abandon them because private planning tools carry no
external consequence for slipping.

## 2. Target users & MVP audience restriction

Primary: university/college students in study groups or accountability
pods. MVP pilot is restricted to users 18 and older, enforced by
self-attestation at signup plus Terms of Service — high-school users are
explicitly out of scope for now, since supporting minors adds consent,
safeguarding, and data-handling requirements that shouldn't be absorbed
implicitly into a side project's MVP. Revisit only as a deliberate,
separately-scoped decision later.

## 3. MVP scope (final)

Auth (Better Auth: email/password, verification, reset), subjects, tasks,
daily check-in (immutable snapshot, explicit audience), one invite-only
group model with owner/member roles, group check-in feed scoped to the
audience chosen at submission, streak with defined semantics, weekly
summary (background job), block/report/leave, account deletion with a
defined retention policy.

Cut from MVP, confirmed across all three revisions: friend graph/search/
global discovery, online status, Redis, Socket.IO, AI features,
calendars/timetables, Cloudinary/file uploads, push notifications.

## 4. System architecture

Modular monolith (Express + TypeScript + Prisma + PostgreSQL). No Redis in
MVP. No separate worker service — background work runs via a Postgres-
backed job table polled by a small in-process scheduler (§12), which
avoids adding infrastructure while still making email delivery and
deferred work durable across restarts.

```
Client (React SPA, app.studypact.com)
   |  credentialed fetch, same-site cross-origin
   v
API (Express, api.studypact.com)
   Better Auth handler mounted at /api/auth/*  (before express.json())
   v
Routes -> Controllers -> Services -> Repositories (where they earn it) -> Prisma -> PostgreSQL
                              |
                              +-- Email provider (Resend/Postmark/SES) -- called only from job workers, never inline in request handlers
                              +-- Postgres job table -- durable queue for verification/reset/weekly-summary/deletion-purge
```

Backend module layout — feature-oriented, not layer-first:

```
src/
  modules/
    auth/         # Better Auth config + our authorization helpers (ownership checks)
    subjects/
    tasks/
    check-ins/
    groups/
    jobs/         # job table, worker loop, job handlers
  infrastructure/ # prisma client, email provider client
  config/
  middleware/
  shared/
```

Repositories are added inside a module only where they encapsulate real
behavior (a complex query, a transaction boundary) — not as an automatic
one-line wrapper around every Prisma call.

## 5. Domain & cookie topology (locked before auth work starts)

Vercel/Render's default domains (`studypact.vercel.app`,
`studypact-api.onrender.com`) are cross-site to each other, and a
`SameSite=Lax` session cookie is not reliably sent on cross-site fetch/XHR
calls — only on top-level navigations. That would silently break the
SPA's authenticated API calls.

Decision: same registrable domain, different subdomains —
`app.studypact.com` (frontend, Vercel) and `api.studypact.com` (backend,
Render/Railway). Subdomains of the same site are same-site to browsers, so
`SameSite=Lax` cookies behave correctly, while still being cross-origin
(so CORS with `credentials: true` and an explicit origin allowlist is
still required — same-site ≠ same-origin). This requires owning
`studypact.com` (or an equivalent single domain) and pointing both
subdomains at it before the auth milestone begins.

_(Errata v3.1 §7: the `SameSite=None; Secure` fallback originally listed
here is dropped — third-party-cookie restrictions make it unreliable, not
just stricter. The custom-domain topology, or a Vercel rewrite of `/api/*`
to the backend, is a hard prerequisite of the auth milestone, not an
option among several.)_

## 6. Authentication — Better Auth (library-first)

Confirmed current state: Lucia was deprecated as a library in March 2025
(its maintainer turned it into a reference/architecture guide rather than
keep maintaining it as adoption moved to Better Auth) and is recommended
only for learning, not new projects. Better Auth is TypeScript-first,
framework-agnostic, actively released, and provides email/password auth,
session management, and social login without hand-rolled JWT/cookie/CSRF
code. Decision stands: Better Auth, configured with the Prisma adapter.

Verified setup constraints for Express (from Better Auth's own Express
integration doc):

- The project must use ESM (`"type": "module"` in `package.json`) —
  CommonJS isn't supported.
- The Better Auth handler is mounted at
  `app.all("/api/auth/*", toNodeHandler(auth))` before `express.json()` is
  applied; applying `express.json()` first leaves the client stuck on
  "pending."
- CORS must be configured with an explicit origin (not `*`) and
  `credentials: true` for the frontend's subdomain.

_(Errata v3.1 §5: Express 5 is the pinned major, so the route is actually
`app.all("/api/auth/*splat", toNodeHandler(auth))`.)_

### Session schema

Better Auth's actual session table fields, per its current docs: `id`
(PK), `userId` (FK), `token` (the session token — used directly as the
session cookie value, stored as-is, not hashed, by Better Auth's default
adapter), `expiresAt`, `ipAddress` (optional), `userAgent` (optional),
`createdAt`, `updatedAt`. There is no default `last_used_at` field —
`updatedAt` and the `updateAge`-driven expiry refresh serve that role. The
actual Prisma schema will be produced by running `npx auth@latest
generate` against the chosen config (M2) and committed as the source of
truth.

Since the DB-stored token is unhashed by default, a database compromise
exposes live session tokens directly — acceptable for an MVP with
restricted DB access and short session lifetimes, but flagged explicitly.
`ipAddress`/`userAgent` are sensitive metadata too: retain them only as
long as the session row exists, and delete them as part of account
deletion (§16), not just the user row.

Password hashing: Better Auth uses scrypt by default (memory-hard,
brute-force resistant) — confirmed from its security reference docs.

### Session behavior to configure explicitly

- `session.expiresIn`: 7 days (library default) — acceptable for MVP.
- `session.freshAge`: require a fresh session (re-authentication or
  recent login) for the account-deletion action specifically (§16).
- `revokeOtherSessions: true` on password change.
- CSRF: rely on Better Auth's built-in origin validation + `SameSite=Lax`
  cookies + Fetch Metadata checks (all on by default) — do not set
  `disableCSRFCheck` or `disableOriginCheck`. `trustedOrigins` set to
  exactly `["https://app.studypact.com"]` in production.

_(Errata v3.1 §4: two options must be set explicitly, not assumed as
defaults:)_

```ts
verification: { storeIdentifier: "hashed" },   // default is not hashed
emailAndPassword: {
  enabled: true,
  revokeSessionsOnPasswordReset: true,          // default is false
  requireEmailVerification: true,
  sendVerificationEmail: async ({ user, url, token }) => { /* enqueue job, don't await send */ },
  sendResetPassword: async ({ user, url, token }) => { /* enqueue job, don't await send */ },
},
```

_(Errata v3.1 §6: proxy trust must be configured explicitly —
`app.set("trust proxy", 1)` plus
`advanced: { ipAddress: { trustedProxies: [...] } }` and
`rateLimit: { storage: "database" }`. A test confirms a spoofed
`X-Forwarded-For` cannot bypass rate limiting.)_

## 7. Authorization & group governance

Every group needs minimal roles, not just an implicit flat member list:

- **owner**: the creator; can remove members, delete the group,
  generate/revoke invites, transfer ownership. A group cannot exist
  without an owner — if the owner leaves, ownership transfers to the
  longest-standing remaining member automatically, or the group is
  archived if no members remain.
- **member**: can post check-ins to the group, leave voluntarily,
  generate invites (default: owner-only), and report content.

Maximum group size for MVP: a fixed cap (e.g., 12), configurable.

Blocking does not auto-remove group co-membership. Blocking instead: hides
the blocked user's check-ins from the blocker and vice versa, prevents the
blocked user from inviting the blocker again, and is visible to the group
owner as a signal. Reports are routed to the group owner (in-app) and, for
the MVP's low user count, to an admin email alert.

_(Errata v3.1 §10: reports naming the group owner, or targeting the group
as a whole, go to the platform admin only; ordinary reports notify both
owner and admin. `reports` gets explicit nullable FKs —
`reported_user_id`, `check_in_id`, `group_id` — with a check constraint on
valid combinations, plus `status`, `assigned_to`, `resolution`,
`resolved_at`.)_

## 8. Invite-code security

- Invite value: cryptographically random, high-entropy token (a readable
  short code may be displayed, but the thing that grants access is a long
  random token in the link).
- Stored in the database as a hash of the token, not the raw value.
- Each invite has an expiration (default 7 days), an optional max-use
  count (default: single-use), and can be revoked by the owner at any
  time.
- Join attempts are rate-limited per IP and per account.
- An invalid/expired/revoked invite returns a generic error that doesn't
  confirm or deny whether a group with that invite ever existed.

## 9. Database design

Better Auth owns `user`, `session`, `account`, `verification` (generated
via its Prisma generator — M2). Application tables:

- `user_profiles` (1:1 with Better Auth's `user`): `timezone` (IANA
  string, required), display preferences.
- `subjects` (M:1 user).
- `tasks` (M:1 user, M:1 subject nullable), `planned_for_date`.
- `groups` (owner_id FK to user), `group_members` (user_id, group_id,
  role, joined_at), `group_invites` (token_hash, group_id, created_by,
  expires_at, max_uses, use_count, revoked_at).
- `check_ins` (user_id, local_date, timezone, submitted_at,
  study_minutes, reflection_text or null after redaction — see §10).
- `check_in_task_snapshots` (check_in_id, task_id nullable,
  title_snapshot, subject_name_snapshot, planned_for_date_snapshot,
  completed_snapshot) — covers every task planned for that day, not only
  completed ones.
- `check_in_audiences` (check_in_id, group_id, shared_at) — explicit,
  chosen at submission (§10), not implicitly "every group I'm in."
- `reports` (see §7 for the errata-corrected schema).
- `jobs` (see §12 for the errata-corrected schema).

Unique constraint `(user_id, local_date)` on `check_ins` — one check-in
per user per computed local day.

## 10. Check-in model — immutable core, auditable exceptions

- Task snapshots and submission metadata: permanently immutable once
  written.
- `reflection_text`: editable within a short window after submission
  (e.g., 10 minutes); after that window, it can only be redacted
  (replaced with a tombstone marker, original discarded) via an explicit,
  logged action.
- Explicit audience at submission: the user selects which of their groups
  receive this check-in. `check_in_audiences` records exactly what was
  chosen.
- Authorization for reading a check-in: audience-group members can read
  it; a user who leaves a group loses access to that group's future
  check-ins immediately and stops seeing that group's historical feed
  once they leave. If a group is deleted, its `check_in_audiences` rows
  are deleted with it.

_(Errata v3.1 §9: audience groups chosen before submission may be removed
afterward — narrowing only. Groups may never be added post-submission,
since that would be retroactive disclosure. A redaction applies to all
audiences simultaneously.)_

## 11. Timezone & streak semantics

- `timezone` must be a valid IANA identifier — never a raw UTC offset.
- `local_date` is computed server-side at submission time from the
  profile timezone in effect at that moment, and stored — never
  recomputed later.
- Timezone-change throttling: a profile timezone change takes effect
  starting the next local day, not immediately.
- No backfilling — a check-in can only be created for the current
  `local_date`.
- Streak-credit floor: a submission only counts toward a streak if it has
  at least one substantive field — one task snapshot, positive
  `study_minutes`, or non-empty `reflection_text`.

## 12. Background job processing (Postgres-backed, no Redis)

`jobs` table: `id`, `type` (`SEND_VERIFICATION_EMAIL` /
`SEND_PASSWORD_RESET_EMAIL` / `SEND_WEEKLY_SUMMARY` /
`PURGE_DELETED_ACCOUNT`), `payload` (jsonb), `status`
(pending/processing/done/failed), `attempts`, `run_after`, `created_at`,
`updated_at`. A single in-process worker polls for pending jobs where
`run_after <= now()`, claims a row, executes the handler, and marks it
done or failed with backoff via `run_after`.

_(Errata v3.1 §2: the claim query must use a locking `SELECT`, not a bare
`UPDATE ... SKIP LOCKED`:)_

```sql
WITH claimed AS (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_after <= NOW()
  ORDER BY run_after, created_at
  FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE jobs SET status = 'processing', locked_at = NOW(), locked_by = $worker_id
WHERE id IN (SELECT id FROM claimed) RETURNING *;
```

`jobs` gains: `locked_at`, `locked_by`, `lease_expires_at` (a stuck
`processing` row past its lease is reclaimed by a sweep), `last_error`,
`completed_at`, `idempotency_key`. The system promises at-least-once
delivery — every job handler must be idempotent.

_(Errata v3.1 §3: raw auth tokens must not sit in plain job payloads.
`payload` for the email jobs is encrypted at the application layer before
insert, keyed off a dedicated app secret separate from
`BETTER_AUTH_SECRET`, and the worker nulls the payload column immediately
after a successful send. Job payloads are never written to logs.)_

_(Errata v3.1 §1: this milestone — job table + email provider — moves
before auth in the build order, since Better Auth's email callbacks need
somewhere to enqueue delivery. Our callback does a fast, synchronous
job-table insert, not awaited network I/O, which satisfies Better Auth's
guidance not to await the send inside the callback.)_

## 13. REST API — high-level resource groups

`/api/auth/*` (handled entirely by Better Auth — note: does not follow
the app's `{success, data, error}` response envelope, Better Auth owns its
own shape), `/users/me`, `/subjects`, `/tasks`, `/check-ins` (create
today's, list history, redact reflection), `/groups` (create,
join-by-invite, leave, members, feed, invites create/revoke), `/reports`,
`/progress` (streak, completion rate, weekly hours). No `/friends`. Full
per-endpoint spec is written during the API-design milestone against this
resource list.

## 14. Security strategy

Prisma's parameterized query API substantially reduces SQL-injection risk
— it does not make injection structurally impossible. Raw-query escape
hatches are banned or code-reviewed explicitly if ever used. Password
hashing and session/CSRF handling are owned by Better Auth. Invite tokens
and verification/reset tokens are stored hashed. Rate limiting applies
globally plus a stricter limit on login/reset/join-by-invite. Ownership
checks live in service methods, never trust a client-supplied `user_id`.

## 15. Privacy & safety

No global user search/discovery — joining is invite-only. Check-in
visibility is explicit-audience, not implicit. Block and report exist in
MVP. No online-status feature at all, in MVP or V1. Moderation workflow: a
report triggers an admin email alert; resolution for the MVP's 20–30
pilot users is a secured internal admin action, not ad hoc editing of
production rows.

## 16. Account deletion & retention

Deletion requires a fresh session before the action is accepted. On
confirmed request: account immediately deactivated (login blocked), all
sessions revoked, removed from all group visibility immediately,
reflection text erased immediately.

_(Errata v3.1 §8: simplified from the original conditional retention
path. Unconditional now: erase reflections and deactivate immediately →
7-day cancellation window (reactivate via a dedicated "cancel deletion"
link, since login itself is blocked) → hard-delete the user's subjects,
tasks, check-ins, task snapshots, and check-in audiences outright at the
end of that window, no retained placeholder rows. Remaining group members
see a generic gap in their feed history. Leans on Better Auth's own
`user.deleteUser` config — `sendDeleteAccountVerification`,
`beforeDelete`, `afterDelete` hooks — rather than a fully bespoke flow.)_

Open reports involving the deleted user are retained in anonymized form
for 90 days in case of an active moderation dispute, then purged. Backups
are covered by the hosting provider's standard retention window, not
purged out-of-band — a known limitation, not promised away.

## 17. Testing strategy

Auth/authz test list: duplicate registration, invalid credentials,
enumeration resistance, expired/tampered session, revoked-session reuse,
reset-token reuse, rate-limit enforcement on login/reset/invite-join.
Authorization tests: a non-audience-member cannot read a check-in; an
audience-group member can; a departed member loses access to that group's
future check-ins; a blocked user cannot read the blocker's check-ins; the
author can redact a reflection within the correction window but cannot
alter task snapshots ever; a non-owner cannot revoke another member's
invite or remove another member from the group.

## 18. Deployment & dependency management

Domain/cookie topology locked before the auth milestone. ESM required
project-wide once Better Auth is added. Exact lockfile committed, no
unconstrained semver ranges on `better-auth` given its fast release
cadence — dependency bumps go through a PR with the auth test suite run
and a staging deploy before hitting production.

## 19. Migration ownership (single authority)

Better Auth's `generate` command (the correct one for a Prisma adapter —
its `migrate` CLI command only works with its built-in Kysely adapter, not
Prisma) produces/updates the Prisma schema for user/session/account/
verification. Workflow: run `generate` → review the diff → commit the
resulting `schema.prisma` changes → Prisma Migrate is the sole migration
authority from that point on for the whole database. Better Auth's own
migration command is never run against this project's database.

## 20. Roadmap & milestones

See `docs/roadmap.md` for the current milestone order (reflects the
Errata v3.1 §1 reorder).

## 21. Repo structure

Monorepo: `apps/api`, `apps/web`, `packages/shared-types`, `docs/`,
`.github/workflows/`.

## 22. Timeline

M1–M2 ≈ 2wk · M3 (jobs + email, moved earlier) ≈ 1.5wk · M4 (auth, now
includes domain/cookie setup + expanded test suite) ≈ 2.5–3wk · M5
(subjects/tasks) ≈ 1.5wk · M6 (immutable check-in + timezone/streak) ≈
2wk · M7 (groups + roles + invites) ≈ 2wk · M8 (audiences + block/report)
≈ 1.5wk · M9 (deletion flow) ≈ 1wk · M10 ≈ 1.5–2wk. Total ≈ 15–17 weeks
part-time.

## 23. Product-validation success criteria

20–30 pilot users, ≥50% complete three check-ins in week one, ≥30% still
active week two, ≥5 groups show recurring multi-user activity in month
one — revisited once real usage data exists.

## Sources (Better Auth claims verified against current docs)

- Session Management
- Database — Core Schema
- Security
- Express Integration
- Email & Password
- Options Reference
- Node.js Authentication: Migration from Lucia to Better Auth
- Lucia GitHub — Future plans discussion #1707
