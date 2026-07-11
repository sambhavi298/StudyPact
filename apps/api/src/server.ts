import { createApp } from './app.js';
import { env } from './config/env.js';

// Process startup lives here, separate from app.ts, so that importing the
// Express app (e.g. in tests via Supertest) never triggers environment
// validation or port binding. Only running the actual server does.
const app = createApp();

app.listen(env.PORT, () => {
  console.log(`StudyPact API listening on port ${env.PORT}`);
});
