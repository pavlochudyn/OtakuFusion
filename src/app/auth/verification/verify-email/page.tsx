import { pageMetadata } from '@/config/page-meta';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { VerifyEmailPageContent } from '@/features/auth/ui/VerifyEmailPageContent';
import { emailEnabled } from '@/server/auth/email-enabled';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata('verify');
export default function VerifyEmailPage() {
  if (!emailEnabled()) redirect('/profile/manage');
  return (
    <Suspense fallback={null}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
