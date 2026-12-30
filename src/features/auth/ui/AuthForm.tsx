'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { AuthField } from './fields/AuthField';
import { ProviderButtons } from './fields/ProviderButtons';
import { useState, type FormEvent } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { withNextQuery } from '../lib/safe-next-path';
import { localizeMessage } from '@/i18n/localize-message';
import { register, login } from '../lib/way-schema';
import './AuthForm.scss';

export function AuthForm({
  next = null,
  error,
  registerMode = false,
  recovery = false,
  onDone,
}: {
  next?: string | null;
  error?: string;
  registerMode?: boolean;
  /** True when the server can send password reset emails. */
  recovery?: boolean;
  onDone?: () => void;
}) {
  const { t } = useTranslation('common');
  const [busy, setBusy] = useState(''),
    [visible, setVisible] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter(),
    ctx = useAuth();

  const redirectTo = onDone ? undefined : next || '/profile';
  const unavailable = 'Service temporarily unavailable. Please try again.';
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const val = (k: string) => String(f.get(k) || '');
    const password = val('password');
    const identifier = val(registerMode ? 'email' : 'identifier');
    const data = registerMode
      ? register.safeParse({
          email: identifier,
          username: val('username'),
          password,
        })
      : login.safeParse({ identifier, password });
    const issues: Record<string, string> = {};
    if (!data.success)
      for (const issue of data.error.issues)
        issues[String(issue.path[0])] ??= issue.message;
    if (registerMode && password !== val('confirm'))
      issues.confirm = 'Passwords do not match.';
    setErrors(issues);
    if (!data.success || Object.keys(issues).length) return;
    setBusy('form');
    try {
      if (registerMode) {
        const r = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data.data),
        });
        if (!r.ok) {
          setErrors({ form: (await r.json()).message || unavailable });
          return;
        }
      }
      const result = await ctx.login(identifier, password);
      if (!result.ok) {
        setErrors({ form: result.message || unavailable });
        return;
      }
      if (onDone) onDone();
      else {
        router.replace(redirectTo!);
        router.refresh();
      }
    } catch {
      setErrors({ form: unavailable });
    } finally {
      setBusy('');
    }
  }
  async function oauth(id: string) {
    setBusy(id);
    try {
      await signIn(id, { redirectTo: redirectTo || location.href });
    } catch {
      setErrors({ form: unavailable });
      setBusy('');
    }
  }
  return (
    <form
      method="post"
      className="way-auth-form"
      noValidate
      onSubmit={submit}
      aria-busy={!!busy}
    >
      <h2>{t(registerMode ? 'auth.create' : 'auth.signInTitle')}</h2>
      <fieldset disabled={!!busy}>
        <ProviderButtons busy={busy} onChoose={oauth} />
        <div className="way-or">{t('auth.or')}</div>
        {registerMode ? (
          <>
            <AuthField
              name="username"
              title={t('auth.username')}
              autoComplete="username"
              error={errors.username}
            />
            <AuthField
              name="email"
              title={t('auth.emailAddress')}
              type="email"
              autoComplete="email"
              error={errors.email}
            />
          </>
        ) : (
          <AuthField
            name="identifier"
            title={t('auth.emailOrUsername')}
            autoComplete="username"
            error={errors.identifier}
          />
        )}
        <AuthField
          name="password"
          title={t('auth.password')}
          type="password"
          autoComplete={registerMode ? 'new-password' : 'current-password'}
          error={errors.password}
          visible={visible}
          onToggle={() => setVisible(!visible)}
        />
        {registerMode && (
          <AuthField
            name="confirm"
            title={t('auth.confirmPassword')}
            type="password"
            autoComplete="new-password"
            error={errors.confirm}
            visible={visible}
          />
        )}
        {registerMode && !recovery && (
          <p className="way-auth-note">{t('auth.recoveryNote')}</p>
        )}
        {(errors.form || error) && (
          <small role="alert">
            {errors.form
              ? localizeMessage(errors.form)
              : t(
                  error === 'ProviderUnavailable'
                    ? 'auth.providerUnavailable'
                    : error === 'OAuthAccountNotLinked'
                      ? 'auth.notLinked'
                      : 'auth.signInFailed'
                )}
          </small>
        )}
        <Button tone="primary" type="submit" className="way-submit">
          {t(
            busy === 'form'
              ? 'auth.wait'
              : registerMode
                ? 'auth.create'
                : 'auth.signIn'
          )}
        </Button>
      </fieldset>
      {!registerMode && recovery && (
        <Link href="/auth/forgot-password">{t('auth.forgot')}</Link>
      )}
      <Link
        href={withNextQuery(
          registerMode ? '/auth/login' : '/auth/register',
          onDone && typeof window !== 'undefined'
            ? location.pathname + location.search
            : next
        )}
      >
        {t(registerMode ? 'auth.haveAccountSignIn' : 'auth.create')}
      </Link>
    </form>
  );
}
