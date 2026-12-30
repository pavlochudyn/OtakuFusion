'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeMessage } from '@/i18n/localize-message';
import { Button } from '@/components/ui/Button';
import './AuthForm.scss';

export function ForgotPasswordForm({ available }: { available: boolean }) {
  const { t, i18n } = useTranslation('common');
  const [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const email = String(new FormData(e.currentTarget).get('email') || '');
    setBusy(true);
    setError('');
    try {
      const lang = i18n.language?.split('-')[0];
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          lang: lang === 'uk' || lang === 'de' ? lang : 'en',
        }),
      });
      if (res.ok) setSent(true);
      else setError((await res.json().catch(() => null))?.message ?? '');
      if (!res.ok) setError((old) => old || 'Something went wrong.');
    } catch {
      setError('Service temporarily unavailable. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      method="post"
      className="way-auth-form"
      noValidate
      onSubmit={submit}
      aria-busy={busy}
    >
      <h2>{t('auth.forgotTitle')}</h2>
      {!available ? (
        <p className="way-auth-note">{t('auth.recoveryNote')}</p>
      ) : sent ? (
        <p className="way-auth-note" role="status">
          {t('auth.resetSent')}
        </p>
      ) : (
        <fieldset disabled={busy}>
          <p className="way-auth-note">{t('auth.forgotHint')}</p>
          <div>
            <label htmlFor="way-email">{t('auth.emailAddress')}</label>
            <div className="way-input">
              <input
                id="way-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                aria-invalid={!!error}
                aria-describedby={error ? 'err-email' : undefined}
              />
            </div>
          </div>
          {error && (
            <small role="alert" id="err-email">
              {localizeMessage(error)}
            </small>
          )}
          <Button tone="primary" type="submit" className="way-submit">
            {t(busy ? 'auth.wait' : 'auth.sendResetLink')}
          </Button>
        </fieldset>
      )}
      <Link href="/auth/login">{t('auth.backToLogin')}</Link>
    </form>
  );
}
