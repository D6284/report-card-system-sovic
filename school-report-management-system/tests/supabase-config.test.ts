import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSupabasePublicConfigured,
  getSupabasePublicConfigIssue,
  isValidSupabasePublicConfig,
  isValidSupabaseServiceKey,
  resolveSupabasePublicConfigFromEnv,
  resolveSupabasePublicConfig,
} from '../lib/supabase/public-config.ts';

test('public Supabase config requires explicit Vercel project settings', () => {
  const empty = resolveSupabasePublicConfig(undefined, undefined);
  assert.deepEqual(empty, { url: '', anonKey: '' });
  assert.equal(isValidSupabasePublicConfig(empty), false);
  assert.deepEqual(resolveSupabasePublicConfig('https://new-project.supabase.co', 'sb_publishable_public-key'), {
    url: 'https://new-project.supabase.co',
    anonKey: 'sb_publishable_public-key',
  });
  assert.equal(isValidSupabasePublicConfig({
    url: 'https://new-project.supabase.co',
    anonKey: 'sb_secret_do-not-use-on-client',
  }), false);
  assert.equal(isSupabasePublicConfigured(), isValidSupabasePublicConfig(resolveSupabasePublicConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      || process.env.SUPABASE_ANON_KEY
      || process.env.SUPABASE_PUBLISHABLE_KEY,
  )));
  assert.deepEqual(resolveSupabasePublicConfigFromEnv({
    SUPABASE_URL: 'https://project-one.supabase.co/',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_public-key',
  }), {
    url: 'https://project-one.supabase.co',
    anonKey: 'sb_publishable_public-key',
  });
  assert.match(getSupabasePublicConfigIssue({ url: '', anonKey: '' }) ?? '', /NEXT_PUBLIC_SUPABASE_URL/);
  assert.match(getSupabasePublicConfigIssue({
    url: 'https://project-one.supabase.co',
    anonKey: 'sb_secret_server-only',
  }) ?? '', /service-role\/secret key/);
});

test('legacy service-role JWT must belong to the configured project', () => {
  const jwt = (role: string, ref: string) => `eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify({ role, ref })).toString('base64url')}.signature`;
  const key = (ref: string) => jwt('service_role', ref);
  assert.equal(isValidSupabaseServiceKey(key('project-one'), 'https://project-one.supabase.co'), true);
  assert.equal(isValidSupabaseServiceKey(key('project-two'), 'https://project-one.supabase.co'), false);
  assert.match(getSupabasePublicConfigIssue({
    url: 'https://project-one.supabase.co',
    anonKey: jwt('anon', 'project-two'),
  }) ?? '', /different projects/);
});
