import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../../src/app.js';

test('GET /api/docs/openapi.json exposes the OpenAPI document', async () => {
  const response = await supertest(createApp()).get('/api/docs/openapi.json');
  assert.equal(response.status, 200);
  assert.equal(response.body.openapi, '3.0.3');
  assert.equal(response.body.info.title, 'SafeHer API');
  assert.ok(response.body.paths['/health']);
  assert.ok(response.body.paths['/health/ready']);
});
