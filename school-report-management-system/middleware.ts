import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseSetupMessage, isSupabasePublicConfigured } from '@/lib/supabase/config';
import { SUPABASE_PUBLIC_CONFIG } from '@/lib/supabase/public-config';
import { isLocalAuthEnabled, readLocalSessionFromRequest } from '@/lib/auth/local-token';

type UserRole = 'super_admin' | 'school_admin' | 'teacher' | null;

async function getUserRole(supabase: ReturnType<typeof createServerClient>, userId: string): Promise<UserRole> {
  try {
    const [{ data: profile }, { data: membership }] = await Promise.all([
      supabase.from('profiles').select('is_super_admin').eq('id', userId).maybeSingle(),
      supabase.from('school_memberships').select('role').eq('user_id', userId).eq('is_active', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (profile?.is_super_admin) return 'super_admin';
    if (membership?.role === 'school_admin' || membership?.role === 'teacher') return membership.role;
    return null;
  } catch {
    return null;
  }
}

function portalForRole(role: UserRole | null): string {
  if (role === 'super_admin') return '/super-admin/dashboard';
  if (role === 'school_admin') return '/admin/dashboard';
  if (role === 'teacher') return '/teacher/dashboard';
  return '/login';
}

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const path = req.nextUrl.pathname;
  const open = path.startsWith('/login') || path.startsWith('/reset-password') || path.startsWith('/auth/callback') || path.startsWith('/auth/admin-direct');
  if (isLocalAuthEnabled()) {
    const local = await readLocalSessionFromRequest(req);
    if (local && path === '/login') return NextResponse.redirect(new URL('/dashboard', req.url));
    if (local && (path.startsWith('/admin/login') || path.startsWith('/teacher/login'))) return NextResponse.redirect(new URL(portalForRole(local.role as UserRole), req.url));
    if (local) return res;
  }
  if (!isSupabasePublicConfigured()) {
    if (path === '/login' || path.startsWith('/admin/login') || path.startsWith('/teacher/login')) return res;
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(getSupabaseSetupMessage())}`, req.url));
  }
  const supabase = createServerClient(SUPABASE_PUBLIC_CONFIG.url, SUPABASE_PUBLIC_CONFIG.anonKey, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        const nextRes = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => nextRes.cookies.set(name, value, options));
        res = nextRes;
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  if (!user) {
    if (!open) return NextResponse.redirect(new URL('/login', req.url));
    return res;
  }

  const role = await getUserRole(supabase, user.id);

  if (path === '/login' || path.startsWith('/admin/login') || path.startsWith('/teacher/login')) {
    return NextResponse.redirect(new URL(portalForRole(role), req.url));
  }

  if (path.startsWith('/admin/') && role !== 'super_admin' && role !== 'school_admin') {
    return NextResponse.redirect(new URL(role === 'teacher' ? '/teacher/dashboard' : '/login', req.url));
  }

  if (path.startsWith('/teacher/') && role !== 'teacher') {
    return NextResponse.redirect(new URL(role === 'school_admin' || role === 'super_admin' ? '/admin/dashboard' : '/login', req.url));
  }

  if (path.startsWith('/super-admin/') && role !== 'super_admin') {
    return NextResponse.redirect(new URL(portalForRole(role), req.url));
  }

  return res;
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/).*)'] };
