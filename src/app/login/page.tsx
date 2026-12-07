import { LoginView } from './LoginView';

export const metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginView next={next && next.startsWith('/') && !next.startsWith('//') ? next : undefined} />;
}
