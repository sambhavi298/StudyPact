import express from 'express';
import { healthRouter } from './routes/health.js';

// Pure app construction, no environment loading and no port binding --
// see server.ts for that. This split means importing this module (as
// tests do via Supertest) never touches process.env or opens a socket.
export function createApp() {
  const app = express();
  app.use('/health', healthRouter);
  return app;
}
