import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { isSupabasePublicConfigured, isValidSupabaseServiceKey, SUPABASE_PUBLIC_CONFIG } from './public-config.ts';

/** Service-role client. Server code only; bypasses RLS, so authorize in code before every use. */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabasePublicConfigured()) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be configured for the same project.');
  }
  if (!isValidSupabaseServiceKey(serviceRoleKey)) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for server-side administrative operations.');
  }
  return createClient(SUPABASE_PUBLIC_CONFIG.url, serviceRoleKey, { auth: { persistSession: false } });
}

export function isSupabaseAdminConfigured() {
  return isValidSupabaseServiceKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
}
