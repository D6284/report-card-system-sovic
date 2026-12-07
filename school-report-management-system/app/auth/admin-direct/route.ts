import { NextResponse, type NextRequest } from 'next/server';
import { isDirectAdminAccessEnabled, localAuthConfigurationError, provisionConfiguredAdminSession, writeLocalSession } from '@/lib/auth/local';
import { isSupabaseAdminConfigured } from '@/lib/supabase/admin';

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;
  if (!isDirectAdminAccessEnabled()) return NextResponse.redirect(`${origin}/login?manual=1`);
  const configError = localAuthConfigurationError();
  if (configError) return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(configError)}`);
  if (!isSupabaseAdminConfigured()) return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('Set the server-only SUPABASE_SERVICE_ROLE_KEY in the hosting environment')}`);
  try {
    const session = await provisionConfiguredAdminSession();
    await writeLocalSession(session);
    return NextResponse.redirect(`${origin}/admin/dashboard`);
  } catch (e: any) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(e?.message ?? 'Unable to start admin session')}`);
  }
}
