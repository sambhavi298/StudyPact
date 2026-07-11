import { Router, type Request, type Response } from 'express';
import { pingDatabase } from '../infrastructure/prisma.js';

export const healthRouter = Router();

// Liveness: is the process up? No dependencies checked here on purpose --
// if this fails, the process itself is broken and should be restarted.
// A container orchestrator uses this to decide "kill and restart."
healthRouter.get('/live', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness: can the process serve traffic right now? Checks Postgres via
// Prisma -- added in M2. Before this, checks was always an empty object;
// now it reports real connectivity.
healthRouter.get('/ready', async (_req: Request, res: Response) => {
  const databaseUp = await pingDatabase();

  if (!databaseUp) {
    res.status(503).json({ status: 'unavailable', checks: { database: 'down' } });
    return;
  }

  res.status(200).json({ status: 'ok', checks: { database: 'up' } });
});