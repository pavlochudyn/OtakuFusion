'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';

interface ProfileSettingsDangerZoneProps {
  hasPassword: boolean;
  username: string;
  /** Resolves to an error message, or null when the account is gone. */
  onDeleteAccount: (confirm: string) => Promise<string | null>;
}

export function ProfileSettingsDangerZone({
  hasPassword,
  username,
  onDeleteAccount,
}: ProfileSettingsDangerZoneProps) {
  const { t } = useTranslation('common');
  const [deleteStep, setDeleteStep] = useState<'idle' | 'confirm'>('idle');
  const [isDeleting, setIsDeleting] = useState(false);

  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const ready = hasPassword
    ? confirm.length > 0
    : confirm.trim().toLowerCase() === username.toLowerCase();

  async function handleDeleteAccount(event: FormEvent) {
    event.preventDefault();
    if (!ready || isDeleting) return;
    setIsDeleting(true);
    setError('');
    try {
      const message = await onDeleteAccount(confirm);
      if (message) setError(message);
    } catch {
      setError(t('toast.generic'));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section
      className="profile-settings__danger profile-panel"
      aria-labelledby="profile-danger-heading"
    >
      <div className="profile-settings__danger-head">
        <AlertTriangle
          aria-hidden
          size={20}
          className="profile-settings__danger-icon"
        />
        <div>
          <h3
            id="profile-danger-heading"
            className="profile-settings__danger-title"
          >
            {t('settings.dangerTitle')}
          </h3>
          <p className="profile-settings__danger-desc">
            {t('settings.dangerDesc')}
          </p>
        </div>
      </div>

      {deleteStep === 'idle' ? (
        <button
          type="button"
          className="profile-settings__danger-trigger"
          onClick={() => setDeleteStep('confirm')}
        >
          {t('settings.deleteAccount')}
        </button>
      ) : (
        <form
          className="profile-settings__danger-confirm"
          onSubmit={handleDeleteAccount}
        >
          <p className="profile-settings__danger-question">
            {t('settings.deleteConfirm')}
          </p>
          <label className="profile-settings__danger-field">
            {hasPassword
              ? t('settings.currentPassword')
              : t('settings.typeUsername', { name: username })}
            <span className="profile-settings__input-wrap">
              <input
                className="profile-settings__input"
                type={hasPassword ? 'password' : 'text'}
                autoComplete={hasPassword ? 'current-password' : 'off'}
                maxLength={72}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={isDeleting}
                aria-invalid={!!error}
                autoFocus
              />
            </span>
          </label>
          {error && (
            <p className="profile-settings__danger-error" role="alert">
              {error}
            </p>
          )}
          <div className="profile-settings__danger-actions">
            <button
              type="button"
              className="profile-settings__btn profile-settings__btn--ghost"
              onClick={() => {
                setDeleteStep('idle');
                setConfirm('');
                setError('');
              }}
              disabled={isDeleting}
            >
              {t('actions.cancel')}
            </button>
            <button
              type="submit"
              className="profile-settings__btn profile-settings__btn--danger"
              disabled={isDeleting || !ready}
            >
              {isDeleting ? t('settings.deleting') : t('settings.yesDelete')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
