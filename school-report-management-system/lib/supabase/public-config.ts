type PublicConfig = { url: string; anonKey: string };

function readLegacyKeyClaims(key: string) {
  if (!key.startsWith('eyJ')) return null;
  const segment = key.split('.')[1];
  if (!segment) return null;

  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64 + '='.repeat((4 - base64.length % 4) % 4))) as { role?: string; ref?: string };
  } catch {
    return null;
  }
}

function isProjectKey(key: string, url: string, expectedRole: string) {
  if (key.startsWith('sb_publishable_')) return key.length > 'sb_publishable_'.length;
  const claims = readLegacyKeyClaims(key);
  if (!claims || claims.role !== expectedRole) return false;
  const projectRef = new URL(url).hostname.split('.')[0];
  return !claims.ref || claims.ref === projectRef;
}

export function isValidSupabasePublicConfig(config: { url: string; anonKey: string }): config is PublicConfig {
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url)
    && isProjectKey(config.anonKey, config.url, 'anon');
}

export function isValidSupabaseServiceKey(key: string | undefined, url = SUPABASE_PUBLIC_CONFIG.url): key is string {
  if (!key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) return false;
  if (key.startsWith('sb_secret_')) return key.length > 'sb_secret_'.length;
  const claims = readLegacyKeyClaims(key);
  if (!claims || claims.role !== 'service_role') return false;
  const projectRef = new URL(url).hostname.split('.')[0];
  return !claims.ref || claims.ref === projectRef;
}

export function resolveSupabasePublicConfig(url: string | undefined, anonKey: string | undefined) {
  return { url: url?.trim() ?? '', anonKey: anonKey?.trim() ?? '' };
}

/** The URL and publishable/anon key must both be configured for the same Supabase project. */
export const SUPABASE_PUBLIC_CONFIG = resolveSupabasePublicConfig(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export function isSupabasePublicConfigured() {
  return isValidSupabasePublicConfig(SUPABASE_PUBLIC_CONFIG);
}
