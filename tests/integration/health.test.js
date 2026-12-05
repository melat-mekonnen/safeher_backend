import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../../src/app.js';

test('GET /api/v1/health', async () => {
  const response = await supertest(createApp()).get('/api/v1/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, 'ok');
});

test('GET /api/v1/health/ready reports disconnected without DATABASE_URL', async () => {
  const response = await supertest(createApp()).get('/api/v1/health/ready');
  assert.equal(response.status, 200);
  assert.equal(response.body.data.database.configured, false);
  assert.equal(response.body.data.database.status, 'disconnected');
});
