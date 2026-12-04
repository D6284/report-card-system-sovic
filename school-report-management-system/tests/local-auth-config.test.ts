import test from 'node:test';
import assert from 'node:assert/strict';
import { isLocalAuthEnabled } from '../lib/auth/local-token.ts';

test('local sign-in cannot be enabled in production', () => {
  const enabled = process.env.LOCAL_AUTH_ENABLED;
  const nodeEnv = process.env.NODE_ENV;
  try {
    Reflect.set(process.env, 'NODE_ENV', 'production');
    process.env.LOCAL_AUTH_ENABLED = 'true';
    assert.equal(isLocalAuthEnabled(), false);
  } finally {
    if (enabled === undefined) Reflect.deleteProperty(process.env, 'LOCAL_AUTH_ENABLED');
    else Reflect.set(process.env, 'LOCAL_AUTH_ENABLED', enabled);
    if (nodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
    else Reflect.set(process.env, 'NODE_ENV', nodeEnv);
  }
});

test('local sign-in remains available in development when explicitly enabled', () => {
  const enabled = process.env.LOCAL_AUTH_ENABLED;
  const nodeEnv = process.env.NODE_ENV;
  try {
    Reflect.set(process.env, 'NODE_ENV', 'development');
    process.env.LOCAL_AUTH_ENABLED = 'true';
    assert.equal(isLocalAuthEnabled(), true);
  } finally {
    if (enabled === undefined) Reflect.deleteProperty(process.env, 'LOCAL_AUTH_ENABLED');
    else Reflect.set(process.env, 'LOCAL_AUTH_ENABLED', enabled);
    if (nodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
    else Reflect.set(process.env, 'NODE_ENV', nodeEnv);
  }
});
