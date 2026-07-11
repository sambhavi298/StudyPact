import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /health/live', () => {
  it('returns 200 with the expected JSON body', async () => {
    const app = createApp();
    const res = await request(app).get('/health/live');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /health/ready', () => {
  it('returns 200 with the expected JSON body', async () => {
    const app = createApp();
    const res = await request(app).get('/health/ready');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', checks: { database: 'up' } });
  });
});

describe('unknown routes', () => {
  it('returns 404 for a route that does not exist', async () => {
    const app = createApp();
    const res = await request(app).get('/this-route-does-not-exist');

    expect(res.status).toBe(404);
  });
});
