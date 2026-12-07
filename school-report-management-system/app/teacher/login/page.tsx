import LoginPage from '../../login/page';

export default async function TeacherLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <LoginPage searchParams={searchParams} />;
}
