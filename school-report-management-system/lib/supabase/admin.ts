import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLIC_CONFIG } from './public-config.ts';

function serviceRoleKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key && key !== 'your-service-role-key' ? key : null;
}

function decodeKey(key: string) {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString('utf8')) as { ref?: string; role?: string };
  } catch {
    return null;
  }
}

function adminUrlForKey(key: string) {
  const payload = decodeKey(key);
  if (payload?.ref) return `https://${payload.ref}.supabase.co`;
  return SUPABASE_PUBLIC_CONFIG.url;
}

/** Service-role client. Server code only; bypasses RLS, so authorize in code before every use. */
export function createAdminClient() {
  const key = serviceRoleKey();
  if (!key) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for server-side administrative operations.');
  }
  return createClient(adminUrlForKey(key), key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function isSupabaseAdminConfigured() {
  return Boolean(serviceRoleKey());
}

export function getSupabaseServiceKeyIssue() {
  const key = serviceRoleKey();
  if (!key) return 'SUPABASE_SERVICE_ROLE_KEY is missing.';
  const payload = decodeKey(key);
  if (payload?.role && payload.role !== 'service_role') {
    return `SUPABASE_SERVICE_ROLE_KEY has role "${payload.role}" (expected "service_role").`;
  }
  return null;
}
