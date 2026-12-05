type PublicConfig = { url: string; anonKey: string };

const deploymentPublicConfig: PublicConfig = {
  url: 'https://sasekvhjjiunynekrlfd.supabase.co',
  anonKey: 'sb_publishable_gZvlt4QVbHIGlHOPTtW7Uw_0kMxXfyb',
};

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
  return {
    url: url?.trim().replace(/\/+$/, '') ?? '',
    anonKey: anonKey?.trim() ?? '',
  };
}

export function resolveSupabasePublicConfigFromEnv(env: Record<string, string | undefined>) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || env.SUPABASE_ANON_KEY
    || env.SUPABASE_PUBLISHABLE_KEY;

  if (!url && !anonKey) return deploymentPublicConfig;
  return resolveSupabasePublicConfig(url, anonKey);
}

export function getSupabasePublicConfigIssue(config = SUPABASE_PUBLIC_CONFIG) {
  if (!config.url) {
    return 'Vercel is not providing NEXT_PUBLIC_SUPABASE_URL. Check that it is set for Production and redeploy.';
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url)) {
    return 'NEXT_PUBLIC_SUPABASE_URL must be the project URL (https://<project-ref>.supabase.co), without a path.';
  }
  if (!config.anonKey) {
    return 'Vercel is not providing NEXT_PUBLIC_SUPABASE_ANON_KEY. Set that name, or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, for Production and redeploy.';
  }
  const claims = readLegacyKeyClaims(config.anonKey);
  if (config.anonKey.startsWith('sb_publishable_')) {
    if (config.anonKey.length <= 'sb_publishable_'.length) {
      return 'The publishable key is incomplete. Copy the full key from the same Supabase project.';
    }
  } else if (!claims || claims.role !== 'anon') {
    return 'The public key is invalid for this setting. Use the project publishable key (sb_publishable_...) or legacy anon JWT, not a service-role/secret key.';
  }
  if (claims?.ref && claims.ref !== new URL(config.url).hostname.split('.')[0]) {
    return 'The Supabase URL and anon key belong to different projects. Copy both from the same project.';
  }
  return null;
}

/** The URL and publishable/anon key must both be configured for the same Supabase project. */
export const SUPABASE_PUBLIC_CONFIG = resolveSupabasePublicConfigFromEnv(process.env);

export function isSupabasePublicConfigured() {
  return isValidSupabasePublicConfig(SUPABASE_PUBLIC_CONFIG);
}
