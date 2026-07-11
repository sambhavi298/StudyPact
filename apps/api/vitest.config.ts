import { defineConfig } from 'vitest/config';

// From M2 onward, src/app.ts pulls in the Prisma-backed readiness check,
// so tests do need DATABASE_URL and a running Postgres (see
// infrastructure/prisma.ts). config/env.ts loads it via dotenv/config,
// picking up apps/api/.env automatically when tests run from apps/api.
export default defineConfig({
  test: {
    environment: 'node',
  },
});