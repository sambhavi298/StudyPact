# AGENTS.md — StudyPact repository rules

These rules apply to every coding agent working in this repository
(Claude Code, Antigravity, or any other tool). `CLAUDE.md` mirrors this
file for tools that specifically look for it — the two must stay
consistent. If they ever diverge, treat that as a bug and reconcile them.

## Scope

- Work only inside this repository: `C:\Users\Sambhavi\StudyPact`. Do not
  create a separate clone or copy of the project to work from.
- Do not begin a new milestone without the user's explicit approval, even
  if the roadmap (`docs/roadmap.md`) makes the next step obvious.
- The canonical product/architecture plan is `docs/foundational-plan.md`.
  Do not redesign already-approved milestones without being asked.

## Before starting any work

Run these two commands first:

```bash
git status
git branch --show-current
```

If uncommitted changes exist that you did not just create in this
session (i.e. left by another agent or the user), stop and report them.
Do not overwrite, stash, or discard them. Two agents must never edit the
same files concurrently.

## Secrets and files that must never be committed

- `.env`, `.env.*` (except `.env.example`, which must stay tracked)
- `node_modules/`, `dist/`, `build/`, `coverage/`
- database dumps, local database files
- credentials, access tokens, private keys, API keys
- Docker Desktop configuration, npm cache files
- any other generated secret

Before every commit, check `git status --short` and `git diff --cached`
for anything on this list. If something on this list is staged, unstage
it and fix `.gitignore` rather than committing it anyway.

## Branching

- Direct pushes to `main` are not allowed after the initial M1 scaffold
  commit.
- One branch per milestone or coherent feature:
  `milestone-N-short-description` or `feature/short-description`.
- Before starting a branch: `git checkout main && git pull --ff-only
  origin main`, then `git checkout -b <branch-name>`.

## Required checks before every commit

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm ci` (instead of `npm install`) when validating a clean
dependency install, or before signing off a milestone as complete.

For database-related milestones (M2 onward), also run the relevant
Prisma migration and integration checks once those exist.

Do not commit or push if any required check fails. Fix the failure or
report it — never skip a check to get a commit in.

## Commit discipline

- Commit after a coherent, completed, and verified task — not after every
  file edit or every save.
- Use Conventional Commit messages (`feat:`, `fix:`, `chore:`, `docs:`,
  `test:`, `refactor:`), e.g. `feat: add subject CRUD endpoints`.
- Never force-push (`git push --force` / `--force-with-lease`) without
  explicit user approval in that moment.

## Pushing and pull requests

1. Run all required checks; confirm they pass.
2. Inspect the diff (`git diff --cached --stat`, `git diff --cached
   --check`) for secrets, accidental files, or unrelated changes.
3. Commit with a Conventional Commit message.
4. Push the current branch: `git push -u origin <branch-name>`.
5. Open a pull request. Wait for CI.
6. Do not merge automatically — merging requires explicit user approval.

## Reporting

After completing a task, report:

- branch name
- commit SHA
- commit message
- checks run and their results
- push result
- CI status (if available)

## When in doubt

Stop and ask rather than guessing — especially for: Git identity, force
operations, starting a new milestone, or anything that would touch
`main` directly after the initial scaffold commit.
