import type { NextRequest } from 'next/server';

export const LOCAL_AUTH_COOKIE = 'local_auth_session';

const ROLES = ['super_admin', 'school_admin', 'teacher'];

export function getConfiguredAdminEmail() {
  return (process.env.ADMIN_EMAIL ?? process.env.LOCAL_AUTH_EMAIL ?? '').trim().toLowerCase();
}

export function getConfiguredAdminPassword() {
  return process.env.ADMIN_PASSWORD ?? process.env.LOCAL_AUTH_PASSWORD ?? '';
}

export function isLocalAuthEnabled() {
  const flag = process.env.LOCAL_AUTH_ENABLED;
  if (flag === 'true' || flag === '1') return true;
  if (flag === 'false' || flag === '0') return false;
  return Boolean(getConfiguredAdminEmail() || getConfiguredAdminPassword());
}

export function isDirectAdminAccessEnabled() {
  const v = process.env.ADMIN_DIRECT_ACCESS;
  if (v === 'false' || v === '0') return false;
  return true;
}

export function localAuthConfigurationError(): string | null {
  // Direct passwordless admin mode: only require server-side secrets/keys needed for secure session + DB link.
  const secretValue = process.env.LOCAL_AUTH_SECRET ?? process.env.ADMIN_SESSION_SECRET ?? '';
  const schoolId = process.env.LOCAL_AUTH_SCHOOL_ID ?? '';
  const role = process.env.LOCAL_AUTH_ROLE ?? 'school_admin';
  if (process.env.NODE_ENV === 'production') {
    if (secretValue.length < 32) return 'Set a random LOCAL_AUTH_SECRET (or ADMIN_SESSION_SECRET) of at least 32 characters in the hosting environment.';
    if (schoolId && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(schoolId)) {
      return 'LOCAL_AUTH_SCHOOL_ID must be a valid school UUID when provided.';
    }
  }
  if (role !== 'school_admin') return 'Production admin sign-in is restricted to the school_admin role.';
  return null;
}

function secret() {
  return process.env.LOCAL_AUTH_SECRET ?? process.env.ADMIN_SESSION_SECRET ?? (process.env.NODE_ENV === 'production' ? '' : 'local-auth-dev-secret-change-me');
}

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(value: string) {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/');
  const binary = atob(padded + '='.repeat((4 - padded.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey() {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function encodeLocalSession(session: unknown) {
  const configError = localAuthConfigurationError();
  if (configError) throw new Error(configError);
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(session)));
  const key = await hmacKey();
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function decodeLocalSession(token: string | undefined): Promise<any | null> {
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  try {
    const key = await hmacKey();
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(signature), new TextEncoder().encode(body));
    if (!valid) return null;
    const value = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (!ROLES.includes(value.role)) return null;
    return value;
  } catch {
    return null;
  }
}

export async function readLocalSessionFromRequest(req: NextRequest) {
  if (!isLocalAuthEnabled()) return null;
  return decodeLocalSession(req.cookies.get(LOCAL_AUTH_COOKIE)?.value);
}
