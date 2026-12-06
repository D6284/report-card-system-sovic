import test from 'node:test';
import assert from 'node:assert/strict';
import { localAuthConfigurationError } from '../lib/auth/local-token.ts';

test('passwordless admin mode requires server session secret in production', () => {
  const keys = ['NODE_ENV', 'LOCAL_AUTH_SECRET', 'ADMIN_SESSION_SECRET', 'LOCAL_AUTH_SCHOOL_ID', 'LOCAL_AUTH_ROLE'] as const;
  const original = new Map(keys.map((key) => [key, process.env[key]]));
  try {
    Reflect.set(process.env, 'NODE_ENV', 'production');
    process.env.LOCAL_AUTH_SECRET = 'random-signing-secret-with-at-least-32-chars';
    delete process.env.LOCAL_AUTH_SCHOOL_ID;
    process.env.LOCAL_AUTH_ROLE = 'school_admin';
    assert.equal(localAuthConfigurationError(), null);

    process.env.LOCAL_AUTH_SECRET = 'short';
    assert.match(localAuthConfigurationError() ?? '', /LOCAL_AUTH_SECRET/);

    process.env.LOCAL_AUTH_SECRET = 'random-signing-secret-with-at-least-32-chars';
    process.env.LOCAL_AUTH_ROLE = 'super_admin';
    assert.match(localAuthConfigurationError() ?? '', /restricted to the school_admin role/);
  } finally {
    for (const key of keys) {
      const value = original.get(key);
      if (value === undefined) Reflect.deleteProperty(process.env, key);
      else Reflect.set(process.env, key, value);
    }
  }
});
