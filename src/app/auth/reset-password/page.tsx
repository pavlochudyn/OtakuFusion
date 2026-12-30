import { ResetPasswordForm } from '@/features/auth/ResetPasswordForm';
export const metadata = {
  title: 'New password',
  referrer: 'no-referrer' as const,
};
export default function Page() {
  return <ResetPasswordForm />;
}
