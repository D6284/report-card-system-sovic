import 'server-only';
import { cookies } from 'next/headers';
import { timingSafeEqual } from 'node:crypto';
import type { AppRole, SessionInfo } from './session';
import { decodeLocalSession, encodeLocalSession, getConfiguredAdminEmail, getConfiguredAdminPassword, isDirectAdminAccessEnabled, isLocalAuthEnabled, localAuthConfigurationError, LOCAL_AUTH_COOKIE } from './local-token';
import { createAdminClient, getSupabaseServiceKeyIssue, isSupabaseAdminConfigured } from '@/lib/supabase/admin';

export { getConfiguredAdminEmail, getConfiguredAdminPassword, isDirectAdminAccessEnabled, isLocalAuthEnabled, localAuthConfigurationError, LOCAL_AUTH_COOKIE } from './local-token';

function safeEqual(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  if (aa.length !== bb.length) return false;
  return timingSafeEqual(aa, bb);
}

export function matchesConfiguredAdminCredentials(email: string, password: string) {
  if (!isLocalAuthEnabled() || localAuthConfigurationError()) return false;
  const expectedEmail = getConfiguredAdminEmail();
  const expectedPassword = getConfiguredAdminPassword();
  return safeEqual(email.trim().toLowerCase(), expectedEmail) && safeEqual(password, expectedPassword);
}

async function findAuthUserByEmail(admin: ReturnType<typeof createAdminClient>, email: string) {
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Unable to verify admin account: ${error.message}`);
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

export async function provisionConfiguredAdminSession(): Promise<SessionInfo> {
  const configError = localAuthConfigurationError();
  if (configError) throw new Error(configError);
  if (!isSupabaseAdminConfigured()) throw new Error('SUPABASE_SERVICE_ROLE_KEY is required on the server to connect the configured admin to Supabase.');
  const keyIssue = getSupabaseServiceKeyIssue();
  if (keyIssue) throw new Error(keyIssue);

  const email = getConfiguredAdminEmail() || 'admin@sovic.local';
  const admin = createAdminClient();

  let user = await findAuthUserByEmail(admin, email);
  if (!user) {
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      password: crypto.randomUUID() + 'Aa1!',
      app_metadata: { provider: 'sovic-admin-env', role: 'school_admin' },
      user_metadata: { full_name: 'School Administrator' },
    });
    if (created.error || !created.data.user) throw new Error(`Unable to provision admin account: ${created.error?.message ?? 'unknown error'}`);
    user = created.data.user;
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: user.id,
    full_name: (user.user_metadata?.full_name as string | undefined) ?? 'School Administrator',
    is_active: true,
  }, { onConflict: 'id' });
  if (profileError) throw new Error(`Unable to provision admin profile: ${profileError.message}`);

  let schoolId = (process.env.LOCAL_AUTH_SCHOOL_ID ?? '').trim() || null;
  if (schoolId) {
    const { data: school, error } = await admin.from('schools').select('id').eq('id', schoolId).maybeSingle();
    if (error) throw new Error(`Unable to verify LOCAL_AUTH_SCHOOL_ID: ${error.message}`);
    if (!school) throw new Error('LOCAL_AUTH_SCHOOL_ID does not match an existing school.');
  } else {
    const { data: membership, error: membershipError } = await admin
      .from('school_memberships')
      .select('school_id,role,is_active,created_at')
      .eq('user_id', user.id)
      .eq('role', 'school_admin')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (membershipError) throw new Error(`Unable to load admin school membership: ${membershipError.message}`);
    schoolId = membership?.school_id ?? null;
    if (!schoolId) {
      const { data: anySchool, error: schoolError } = await admin.from('schools').select('id').order('created_at', { ascending: true }).limit(2);
      if (schoolError) throw new Error(`Unable to locate a school workspace: ${schoolError.message}`);
      if ((anySchool ?? []).length === 1) schoolId = (anySchool ?? [])[0].id;
      else throw new Error('Set LOCAL_AUTH_SCHOOL_ID to the target school UUID so the configured admin can be linked safely.');
    }
  }

  const { error: upsertMembershipError } = await admin.from('school_memberships').upsert({
    school_id: schoolId,
    user_id: user.id,
    role: 'school_admin',
    is_active: true,
  }, { onConflict: 'school_id,user_id' });
  if (upsertMembershipError) throw new Error(`Unable to link admin membership: ${upsertMembershipError.message}`);

  return { userId: user.id, role: 'school_admin', schoolId, isClassTeacher: false, fullName: 'School Administrator' };
}

export async function writeLocalSession(session: SessionInfo) {
  const store = await cookies();
  store.set(LOCAL_AUTH_COOKIE, await encodeLocalSession(session), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export async function readLocalSession(): Promise<SessionInfo | null> {
  if (!isLocalAuthEnabled()) return null;
  const store = await cookies();
  return decodeLocalSession(store.get(LOCAL_AUTH_COOKIE)?.value);
}
