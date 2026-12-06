const deploymentPublicConfig = {
  url: 'https://qafhpmcaznceiohjxztm.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFhZmhwbWNhem5jZWlvaGp4enRtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNDAxMzMsImV4cCI6MjExMTkxNjEzM30.m2aBPA4lLM-5iU7ltwjjng6AONeBZzhXnRpK0sh0TcI',
};

type PublicConfig = { url: string; anonKey: string };

function normalize(v: string | undefined) {
  const t = v?.trim();
  return t ? t : undefined;
}

function isValidPublicConfig(config: { url: string | undefined; anonKey: string | undefined }): config is PublicConfig {
  return Boolean(
    config.url
      && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url)
      && config.anonKey
      && config.anonKey.length > 20
      && !/your-|placeholder|replace/i.test(config.anonKey),
  );
}

export function resolveSupabasePublicConfig(url: string | undefined, anonKey: string | undefined) {
  const envConfig = { url: normalize(url), anonKey: normalize(anonKey) };
  if (isValidPublicConfig(envConfig)) return envConfig;
  return deploymentPublicConfig;
}

/**
 * Public Supabase project settings. Environment variables take precedence so
 * the same build can be pointed at the correct project without code changes.
 * NEXT_PUBLIC_* are used by browser/server bundles; SUPABASE_URL/ANON_KEY are
 * accepted as server-side aliases to avoid common Vercel naming mismatches.
 */
export const SUPABASE_PUBLIC_CONFIG = resolveSupabasePublicConfig(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export function isSupabasePublicConfigured() {
  return isValidPublicConfig(SUPABASE_PUBLIC_CONFIG);
}

export function getSupabasePublicConfigIssue() {
  const url = normalize(process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL);
  const key = normalize(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!url && !key) return null;
  if (!url) return 'Supabase URL is missing. Set NEXT_PUBLIC_SUPABASE_URL.';
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) return 'Supabase URL is invalid. Use the project URL like https://<ref>.supabase.co.';
  if (!key) return 'Supabase public key is missing. Set NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable/anon key).';
  if (key.length <= 20 || /your-|placeholder|replace/i.test(key)) return 'Supabase public key is invalid. Use the project publishable/anon key that matches the Supabase URL.';
  try {
    const ref = new URL(url).hostname.split('.')[0];
    const payload = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString('utf8')) as { ref?: string };
    if (payload.ref && payload.ref !== ref) {
      return `Supabase key/project mismatch: URL project is "${ref}" but the key belongs to "${payload.ref}". Use matching URL and key from the same Supabase project.`;
    }
  } catch {
    /* non-JWT publishable keys cannot be decoded; format checks above are enough */
  }
  return null;
}
