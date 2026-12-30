'use client';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeMessage } from '@/i18n/localize-message';

export function AuthField({
  name,
  title,
  type = 'text',
  autoComplete,
  error,
  visible,
  onToggle,
}: {
  name: string;
  title: string;
  type?: string;
  autoComplete: string;
  error?: string;
  visible?: boolean;
  onToggle?: () => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div>
      <label htmlFor={'way-' + name}>{title}</label>
      <div className="way-input">
        <input
          aria-invalid={!!error}
          aria-describedby={error ? 'err-' + name : undefined}
          id={'way-' + name}
          name={name}
          type={type === 'password' && visible ? 'text' : type}
          autoComplete={autoComplete}
          maxLength={type === 'password' ? 72 : 254}
        />
        {onToggle && (
          <button
            type="button"
            aria-label={t(
              visible ? 'settings.hidePassword' : 'settings.showPassword'
            )}
            onClick={onToggle}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <small role="alert" id={'err-' + name}>
          {localizeMessage(error)}
        </small>
      )}
    </div>
  );
}
