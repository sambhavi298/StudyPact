# CLAUDE.md — StudyPact repository rules

This file is for Claude Code (and Claude-based agents) working in this
repository. It mirrors `AGENTS.md`, which is the shared, tool-agnostic
version of the same rules (also followed by Antigravity and any other
coding agent used on this project). If this file and `AGENTS.md` ever
disagree, that's a bug — reconcile them, don't pick one.

## Scope

- Work only inside this repository: `C:\Users\Sambhavi\StudyPact`. Never
  create a separate clone or scratch copy to work from instead.
- Never start a new milestone without the user's explicit approval.
- `docs/foundational-plan.md` is the canonical product/architecture plan.
  Don't redesign already-approved milestones unless asked to.

## Before starting any work

```bash
git status
git branch --show-current
```

If there are uncommitted changes you didn't just make (left by another
agent or the user), stop and report them — don't overwrite or discard
them. Never edit the same files as another agent concurrently.

## Never commit

`.env` / `.env.*` (except `.env.example`), `node_modules/`, `dist/`,
`build/`, `coverage/`, database dumps, credentials, tokens, private keys,
Docker Desktop config, npm cache files, or any other generated secret.
Check `git status --short` and `git diff --cached` before every commit.

## Branching

No direct pushes to `main` after the initial M1 scaffold commit. One
branch per milestone/feature: `milestone-N-description` or
`feature/description`. Start from an up-to-date `main`:

```bash
git checkout main && git pull --ff-only origin main
git checkout -b <branch-name>
```

## Required checks before every commit

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm ci` for clean-install validation or milestone sign-off. For
DB-related milestones (M2+), also run migration/integration checks once
they exist. Never commit or push on a failing check — fix it or report
it.

## Commit and push discipline

- Commit after a coherent, verified task is done — not after every edit.
- Conventional Commit messages (`feat:`, `fix:`, `chore:`, `docs:`,
  `test:`, `refactor:`).
- Never force-push without explicit in-the-moment user approval.
- Push the branch, open a PR, wait for CI. Never auto-merge — that needs
  explicit user approval.

## Report after every task

Branch, commit SHA, commit message, checks run and results, push result,
CI status.

## When in doubt

Stop and ask — especially for Git identity, force operations, starting a
new milestone, or anything touching `main` after the initial commit.
