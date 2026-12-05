import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../../src/app.js';

const app = createApp();

test('protected community endpoints require authentication', async () => {
  for (const [method, path] of [
    ['post', '/api/v1/community/posts'],
    ['put', '/api/v1/community/me/alias'],
    ['get', '/api/v1/moderation/reports'],
    ['get', '/api/v1/notifications'],
    ['get', '/api/v1/admin/audit-logs'],
    ['get', '/api/v1/analytics/overview'],
    ['get', '/api/v1/ai/conversations'],
    ['get', '/api/v1/offline/downloads'],
    ['get', '/api/v1/subscriptions'],
  ]) {
    const response = await supertest(app)[method](path);
    assert.equal(response.status, 401, `${method.toUpperCase()} ${path} should require auth`);
    assert.equal(response.body.success, false);
  }
});

test('POST /api/v1/ai/chat validates the request body', async () => {
  const response = await supertest(app).post('/api/v1/ai/chat').send({});
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('POST /api/v1/ai/chat rejects an empty message', async () => {
  const response = await supertest(app).post('/api/v1/ai/chat').send({ message: '   ' });
  assert.equal(response.status, 400);
});

test('PATCH /api/v1/community/posts/:id requires authentication before validation', async () => {
  const response = await supertest(app).patch('/api/v1/community/posts/abc').send({});
  assert.equal(response.status, 401);
});

test('unknown module routes return 404', async () => {
  const response = await supertest(app).get('/api/v1/does-not-exist');
  assert.equal(response.status, 404);
});

test('OpenAPI document covers the new module endpoints', async () => {
  const response = await supertest(app).get('/api/docs/openapi.json');
  assert.equal(response.status, 200);
  const paths = response.body.paths;
  for (const route of [
    '/community/posts',
    '/community/posts/{id}/comments',
    '/moderation/reports',
    '/challenges',
    '/services',
    '/events',
    '/organizations',
    '/subscription-plans',
    '/notifications',
    '/analytics/overview',
    '/admin/audit-logs',
    '/ai/chat',
    '/knowledge-sources',
    '/offline-packs',
    '/offline/downloads/{id}/sync',
  ]) {
    assert.ok(paths[route], `missing swagger path ${route}`);
  }
});
