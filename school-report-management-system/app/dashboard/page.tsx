import { redirect } from 'next/navigation';
import { getSession, portalForRole } from '@/lib/auth/session';

// Role-based landing. Destinations re-check the role with requireRole().
export default async function Dashboard() {
  const s = await getSession();
  if (!s) redirect('/login');
  redirect(portalForRole(s.role));
}
