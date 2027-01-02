import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { initDatabase } from '../db/index';
import { generateApiToken } from '../auth-token';
import { createApp } from '../index';

describe('death counter', () => {
  let app: Express;
  let token: string;
  const count = (by: unknown) => request(app).post('/api/deaths').set('Authorization', `Bearer ${token}`).send({ by });
  const shown = async () => (await request(app).get('/public/deaths').expect(200)).body.count;

  beforeAll(() => {
    initDatabase(':memory:');
    token = generateApiToken();
    app = createApp();
  });

  it('starts at zero, never goes below, and keeps what was counted', async () => {
    expect(await shown()).toBe(0);
    expect((await count(-1).expect(200)).body.count).toBe(0);
    await count(1).expect(200);
    await count(1).expect(200);
    expect(await shown()).toBe(2);
    await count(-1).expect(200);
    expect(await shown()).toBe(1);

    app = createApp();
    expect(await shown()).toBe(1);
  });

  it('takes only one step at a time', async () => {
    const before = await shown();
    await count('5').expect(400);
    await count(undefined).expect(400);
    expect(await shown()).toBe(before);
  });

  it('goes back to zero on a reset and counts on from there', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    await count(1).expect(200);
    await count(1).expect(200);
    expect((await request(app).get('/api/deaths').set(auth).expect(200)).body.count).toBe(await shown());

    expect((await request(app).delete('/api/deaths').set(auth).expect(200)).body.count).toBe(0);
    expect(await shown()).toBe(0);
    await count(1).expect(200);
    expect(await shown()).toBe(1);
  });
});
