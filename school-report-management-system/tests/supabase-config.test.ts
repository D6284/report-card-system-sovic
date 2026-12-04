import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSupabasePublicConfigured,
  isValidSupabasePublicConfig,
  isValidSupabaseServiceKey,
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
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  )));
});

test('legacy service-role JWT must belong to the configured project', () => {
  const payload = (ref: string) => Buffer.from(JSON.stringify({ role: 'service_role', ref })).toString('base64url');
  const key = (ref: string) => `eyJhbGciOiJub25lIn0.${payload(ref)}.signature`;
  assert.equal(isValidSupabaseServiceKey(key('project-one'), 'https://project-one.supabase.co'), true);
  assert.equal(isValidSupabaseServiceKey(key('project-two'), 'https://project-one.supabase.co'), false);
});
