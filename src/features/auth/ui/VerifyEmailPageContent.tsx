'use client';

import { useTranslation } from '@/i18n/useTranslation';
import { VerifyEmailForm } from '@/features/auth/ui/VerifyEmailForm';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

export function VerifyEmailPageContent() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromUrl = searchParams.get('email')?.trim() ?? '';

  return (
    <>
      <VerifyEmailForm
        initialEmail={emailFromUrl}
        lockEmail={Boolean(emailFromUrl)}
        onVerified={() => router.push('/profile/manage')}
      />

      {!emailFromUrl ? (
        <p className="mt-4 text-center text-xs leading-relaxed text-zinc-500">
          {t('auth.noEmailInLink')}{' '}
          <Link
            href="/auth/register"
            className="text-[var(--color-brand-orange)] underline-offset-2 hover:underline"
          >
            {t('auth.registerAgain')}
          </Link>
          .
        </p>
      ) : null}

      <p className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        <Link
          href="/auth/login"
          className="text-[var(--color-brand-orange)] transition hover:text-[var(--color-brand-orange-light)] hover:underline"
        >
          {t('auth.backToLogin')}
        </Link>
        <span className="hidden text-zinc-700 sm:inline" aria-hidden>
          |
        </span>
        <Link
          href="/auth/register"
          className="text-[var(--color-brand-orange)] transition hover:text-[var(--color-brand-orange-light)] hover:underline"
        >
          {t('auth.create')}
        </Link>
      </p>
    </>
  );
}
