import LoginPage from '../../login/page';

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <LoginPage searchParams={searchParams} />;
}
