import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../../src/shared/utils/tokens.js';

test('password hash and verification utilities round-trip', async () => {
  const hash = await hashPassword('SafeHer-Test-123');
  assert.notEqual(hash, 'SafeHer-Test-123');
  assert.equal(await verifyPassword('SafeHer-Test-123', hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
});
