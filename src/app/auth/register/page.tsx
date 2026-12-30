import { AuthForm } from '@/features/auth/ui/AuthForm';
import { emailEnabled } from '@/server/auth/email-enabled';
import { sanitizeNextPath } from '@/features/auth/lib/safe-next-path';
export const metadata = { title: 'Create account' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const query = await searchParams;
  return (
    <AuthForm
      registerMode
      recovery={emailEnabled()}
      next={sanitizeNextPath(query.next)}
      error={typeof query.error === 'string' ? query.error : undefined}
    />
  );
}
