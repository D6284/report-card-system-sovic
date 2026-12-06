import test from 'node:test';
import assert from 'node:assert/strict';
import { localAuthConfigurationError } from '../lib/auth/local-token.ts';

test('production admin env sign-in requires private strong credentials', () => {
  const keys = [
    'NODE_ENV',
    'LOCAL_AUTH_ENABLED',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD',
    'ADMIN_SESSION_SECRET',
    'LOCAL_AUTH_EMAIL',
    'LOCAL_AUTH_PASSWORD',
    'LOCAL_AUTH_SECRET',
    'LOCAL_AUTH_SCHOOL_ID',
    'LOCAL_AUTH_ROLE',
  ] as const;
  const original = new Map(keys.map((key) => [key, process.env[key]]));
  try {
    Reflect.set(process.env, 'NODE_ENV', 'production');
    process.env.LOCAL_AUTH_ENABLED = 'true';
    process.env.ADMIN_EMAIL = 'admin@example.test';
    process.env.ADMIN_PASSWORD = 'a-unique-password-with-20-chars';
    process.env.LOCAL_AUTH_SECRET = 'random-signing-secret-with-at-least-32-chars';
    delete process.env.LOCAL_AUTH_SCHOOL_ID;
    process.env.LOCAL_AUTH_ROLE = 'school_admin';
    assert.equal(localAuthConfigurationError(), null);

    process.env.ADMIN_PASSWORD = 'short';
    process.env.ADMIN_DIRECT_ACCESS = 'false';
    assert.match(localAuthConfigurationError() ?? '', /ADMIN_PASSWORD/);
    process.env.ADMIN_PASSWORD = 'a-unique-password-with-20-chars';
    delete process.env.ADMIN_DIRECT_ACCESS;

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

test('admin sign-in can be disabled explicitly', () => {
  const enabled = process.env.LOCAL_AUTH_ENABLED;
  const nodeEnv = process.env.NODE_ENV;
  try {
    Reflect.set(process.env, 'NODE_ENV', 'production');
    process.env.LOCAL_AUTH_ENABLED = 'false';
    assert.equal(localAuthConfigurationError(), null);
  } finally {
    if (enabled === undefined) delete process.env.LOCAL_AUTH_ENABLED;
    else process.env.LOCAL_AUTH_ENABLED = enabled;
    if (nodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
    else Reflect.set(process.env, 'NODE_ENV', nodeEnv);
  }
});
