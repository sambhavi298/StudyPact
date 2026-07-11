import { defineConfig } from 'vitest/config';

// No setupFiles here on purpose: the test suite imports src/app.ts only,
// which has zero dependency on environment variables or the database (see
// src/server.ts for where those are actually required). Tests should stay
// that way -- if a future test needs env vars, that's a signal the app/
// server split has been violated somewhere.
export default defineConfig({
  test: {
    environment: 'node',
  },
});
