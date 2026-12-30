import { pageMetadata } from '@/config/page-meta';
import { ResetPasswordForm } from '@/features/auth/ui/ResetPasswordForm';
export const metadata = {
  ...pageMetadata('reset'),
  referrer: 'no-referrer' as const,
};
export default function Page() {
  return <ResetPasswordForm />;
}
