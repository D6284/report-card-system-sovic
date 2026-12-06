import Link from 'next/link';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { signIn } from '@/lib/auth/actions';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { Alert } from '../components/ui';
import { getSupabaseSetupMessage, isSupabasePublicConfigured } from '@/lib/supabase/config';
import { isDirectAdminAccessEnabled } from '@/lib/auth/local';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; manual?: string }> }) {
  const { error, manual } = await searchParams;
  const direct = isDirectAdminAccessEnabled();
  const setupMessage = getSupabaseSetupMessage();
  const configured = isSupabasePublicConfigured();
  if (direct && !error && !manual) {
    await signIn(new FormData());
  }
  return (
    <AuthShell
      title="SOVIC Report Card System"
      description="Open the administrator dashboard."
      footer={<p className="text-slate-500">Teacher sign-in: <Link href="/login?manual=1" className="underline">open manual login</Link></p>}>
      <form action={signIn} className="space-y-5">
        {!configured && <Alert tone="warning" role="status">{setupMessage}</Alert>}
        {error && <Alert tone="error" role="alert">{error}</Alert>}
        {manual && (
          <>
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@school.edu" className="input pl-10" />
              </div>
            </div>
            <PasswordInput name="password" label="Password" />
          </>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> Secure server-side session
          </span>
          {manual && <Link href="/reset-password" className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline">Forgot password?</Link>}
        </div>
        <button className="btn btn-primary btn-block" type="submit">
          {manual ? 'Sign in' : 'Open dashboard'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
