'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeMessage } from '@/i18n/localize-message';
import { Button } from '@/components/ui/Button';
import { password as passwordRule } from '../lib/way-schema';
import './AuthForm.scss';

export function ResetPasswordForm() {
  const { t } = useTranslation('common');
  const [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [visible, setVisible] = useState(false),
    [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const password = String(data.get('password') || '');
    const checked = passwordRule.safeParse(password);
    if (!checked.success) return setError(checked.error.issues[0].message);
    if (password !== data.get('confirm'))
      return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The token lives after "#", so the server never logs it.
        body: JSON.stringify({ token: location.hash.slice(1), password }),
      });
      if (res.ok) {
        history.replaceState(null, '', location.pathname);
        setDone(true);
      } else {
        const body = await res.json().catch(() => null);
        setError(body?.message ?? 'Something went wrong.');
      }
    } catch {
      setError('Service temporarily unavailable. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  function field(name: string, title: string) {
    return (
      <div>
        <label htmlFor={'way-' + name}>{title}</label>
        <div className="way-input">
          <input
            id={'way-' + name}
            name={name}
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={72}
            aria-invalid={!!error}
            aria-describedby={error ? 'err-reset' : undefined}
          />
          {name === 'password' && (
            <button
              type="button"
              aria-label={t(
                visible ? 'settings.hidePassword' : 'settings.showPassword'
              )}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <form
      method="post"
      className="way-auth-form"
      noValidate
      onSubmit={submit}
      aria-busy={busy}
    >
      <h2>{t('auth.resetTitle')}</h2>
      {done ? (
        <p className="way-auth-note" role="status">
          {t('auth.resetDone')}
        </p>
      ) : (
        <fieldset disabled={busy}>
          {field('password', t('settings.newPassword'))}
          {field('confirm', t('settings.confirmNewPassword'))}
          <p className="way-auth-note">{t('settings.ruleLength')}</p>
          {error && (
            <small role="alert" id="err-reset">
              {localizeMessage(error)}
            </small>
          )}
          <Button tone="primary" type="submit" className="way-submit">
            {t(busy ? 'auth.wait' : 'settings.updatePassword')}
          </Button>
        </fieldset>
      )}
      <Link href={done ? '/auth/login' : '/auth/forgot-password'}>
        {t(done ? 'auth.signIn' : 'auth.newLink')}
      </Link>
    </form>
  );
}
