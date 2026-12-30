import { pageMetadata } from '@/config/page-meta';
import { connection } from 'next/server';
import { ForgotPasswordForm } from '@/features/auth/ui/ForgotPasswordForm';
import { emailEnabled } from '@/server/auth/email-enabled';
export const metadata = pageMetadata('forgot');
export default async function Page() {
  // The mailbox is configured on the server, not at build time.
  await connection();
  return <ForgotPasswordForm available={emailEnabled()} />;
}
