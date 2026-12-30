'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  const router = useRouter();
  const { t } = useTranslation('common');

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[var(--of-bg)] pt-[var(--way-page-top)] pb-16 text-center text-[var(--of-text)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,color-mix(in_srgb,var(--of-accent)_16%,transparent),transparent)]" />

      <div className="relative z-10 flex flex-col items-center gap-2 px-4">
        <div className="animate-float">
          <Image
            width={400}
            height={400}
            loading="eager"
            style={{ height: 'auto' }}
            src="/sukuna-404.png"
            alt={t('notFound.alt')}
            sizes="(max-width: 768px) min(90vw, 400px), 400px"
            className="max-w-[min(280px,70vw)]"
          />
        </div>

        <h1 className="mt-4 text-7xl font-bold tracking-tight text-[var(--of-accent)]">
          404
        </h1>

        <p className="max-w-sm text-[15px] text-[var(--of-text-muted)]">
          {t('notFound.message')}
        </p>

        <Button
          tone="primary"
          className="mt-4"
          onClick={() => router.push('/')}
          aria-label={t('notFound.homeAria')}
        >
          {t('notFound.home')}
        </Button>
      </div>
    </div>
  );
}
