import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupabasePublicConfigIssue, isSupabasePublicConfigured, resolveSupabasePublicConfig } from '../lib/supabase/public-config.ts';

test('public Supabase config falls back to committed config but prefers valid env config', () => {
  const fallback = resolveSupabasePublicConfig(undefined, undefined);
  assert.equal(isSupabasePublicConfigured(), true);
  assert.match(fallback.url, /^https:\/\/[a-z0-9-]+\.supabase\.co$/);
  assert.match(fallback.anonKey, /^sb_publishable_/);
  assert.deepEqual(resolveSupabasePublicConfig('https://new-project.supabase.co', undefined), fallback);
  const env = resolveSupabasePublicConfig('https://abc123.supabase.co', 'sb_publishable_abcdefghijklmnopqrstuvwxyz');
  assert.deepEqual(env, { url: 'https://abc123.supabase.co', anonKey: 'sb_publishable_abcdefghijklmnopqrstuvwxyz' });
});

test('reports mismatched Supabase URL/key ref', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://aaaa.supabase.co';
    const payload = Buffer.from(JSON.stringify({ ref: 'bbbb', role: 'anon' })).toString('base64url');
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = `x.${payload}.y`;
    assert.match(getSupabasePublicConfigIssue() ?? '', /mismatch/i);
  } finally {
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  }
});
