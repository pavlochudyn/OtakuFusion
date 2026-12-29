import { AuthForm } from '@/features/auth/AuthForm';
import { sanitizeNextPath } from '@/features/auth/lib/safe-next-path';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const query = await searchParams;
  return (
    <AuthForm
      registerMode
      next={sanitizeNextPath(query.next)}
      error={typeof query.error === 'string' ? query.error : undefined}
    />
  );
}
