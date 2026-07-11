import { Router, type Request, type Response } from 'express';

export const healthRouter = Router();

// Liveness: is the process up? No dependencies checked here on purpose --
// if this fails, the process itself is broken and should be restarted.
// A container orchestrator uses this to decide "kill and restart."
healthRouter.get('/live', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness: can the process serve traffic right now?
//
// M1 has no external dependencies to check yet -- there is no ORM/schema
// until M2 (Prisma), so this only confirms the app finished constructing.
// `checks` is an empty object on purpose: it's the place M2 adds
// `{ database: 'up' | 'down' }` once Prisma gives the app something real
// to ping. Do not read this endpoint as "the database is checked" -- it
// isn't yet, and nothing here talks to Postgres.
healthRouter.get('/ready', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', checks: {} });
});
