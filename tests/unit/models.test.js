import test from 'node:test';
import assert from 'node:assert/strict';
import { models } from '../../src/database/model-registry.js';

test('model registry loads 126 models without a database connection', () => {
  assert.equal(Object.keys(models).length, 126);
  assert.equal(models.Users.getTableName(), 'users');
});
