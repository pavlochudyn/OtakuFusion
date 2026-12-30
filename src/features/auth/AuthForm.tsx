'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { useProviders } from '@/features/auth/useProviders';
import { useState, type FormEvent } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { withNextQuery } from './lib/safe-next-path';
import { localizeMessage } from '@/i18n/localize-message';
import { register, login } from './way-schema';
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
  const providers = useProviders();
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
  function field(name: string, title: string, type: string, auto: string) {
    return (
      <div>
        <label htmlFor={'way-' + name}>{title}</label>
        <div className="way-input">
          <input
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? 'err-' + name : undefined}
            id={'way-' + name}
            name={name}
            type={type === 'password' && visible ? 'text' : type}
            autoComplete={auto}
            maxLength={type === 'password' ? 72 : 254}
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
        {errors[name] && (
          <small role="alert" id={'err-' + name}>
            {localizeMessage(errors[name])}
          </small>
        )}
      </div>
    );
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
        {['Google', 'AniList'].map((x) => (
          <button
            type="button"
            key={x}
            className="way-provider"
            disabled={!providers.enabled(x.toLowerCase())}
            onClick={() => oauth(x.toLowerCase())}
          >
            <b aria-hidden>{x === 'Google' ? 'G' : 'AL'}</b>
            {t('auth.continueWith', { name: x })}
            {!providers.enabled(x.toLowerCase()) && (
              <span className="way-provider-note">{providers.hint}</span>
            )}
            {busy === x.toLowerCase() && <span role="status">…</span>}
          </button>
        ))}
        <div className="way-or">{t('auth.or')}</div>
        {registerMode ? (
          <>
            {field('username', t('auth.username'), 'text', 'username')}
            {field('email', t('auth.emailAddress'), 'email', 'email')}
          </>
        ) : (
          field('identifier', t('auth.emailOrUsername'), 'text', 'username')
        )}
        {field(
          'password',
          t('auth.password'),
          'password',
          registerMode ? 'new-password' : 'current-password'
        )}
        {registerMode &&
          field(
            'confirm',
            t('auth.confirmPassword'),
            'password',
            'new-password'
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
