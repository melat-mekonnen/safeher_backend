import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';

test('GET /api/v1/health', async () => {
  const response = await supertest(createApp()).get('/api/v1/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, 'ok');
});

test('GET /api/v1/health/ready reports database status', async () => {
  const response = await supertest(createApp()).get('/api/v1/health/ready');
  assert.equal(response.status, 200);
  const database = response.body.data.database;
  assert.equal(database.configured, Boolean(env.DATABASE_URL));
  assert.ok(['connected', 'disconnected', 'error'].includes(database.status));
  assert.equal(database.connected, database.status === 'connected');
});
