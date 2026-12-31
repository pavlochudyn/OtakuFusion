'use client';
import { useState, type FormEvent } from 'react';
import { Check, MessageCircle, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n/useTranslation';
import { toast } from '@/lib/toast';
import { MAX_BIO } from '../bio';
import { messageFromResponse } from './profile-edit/profileEditValidation';
import './bio-status.scss';

/** Short status under the name. A click turns it into a field in the same place. */
export function BioStatus() {
  const { t } = useTranslation('common');
  const { user, setUser } = useAuth();
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // After editing, focus goes back to the button the field replaced.
  const [edited, setEdited] = useState(false);
  if (!user) return null;
  const bio = user.bio ?? '';

  if (draft === null)
    return (
      <button
        type="button"
        className={bio ? 'bio-status' : 'bio-status bio-status--empty'}
        title={t('profile.editStatus')}
        autoFocus={edited}
        onClick={() => {
          setEdited(true);
          setDraft(bio);
        }}
      >
        <MessageCircle size={14} aria-hidden />
        <span>{bio || t('profile.addStatus')}</span>
      </button>
    );

  const next = draft.trim();
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!user || busy) return;
    if (next === bio) return setDraft(null);
    setBusy(true);
    try {
      const response = await fetch('/api/user/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: next || null }),
      });
      if (!response.ok) {
        toast.error(await messageFromResponse(response));
        return;
      }
      setUser({ ...user, bio: next || null });
      setDraft(null);
    } catch {
      toast.error(t('toast.tryAgain'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="bio-status bio-status--edit"
      onSubmit={save}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !busy) setDraft(null);
      }}
    >
      <MessageCircle size={14} aria-hidden />
      <input
        autoFocus
        value={draft}
        readOnly={busy}
        maxLength={MAX_BIO}
        aria-label={t('profile.status')}
        placeholder={t('profile.statusPlaceholder')}
        onChange={(event) => setDraft(event.target.value)}
      />
      <small aria-hidden>
        {draft.length}/{MAX_BIO}
      </small>
      <button
        type="submit"
        disabled={busy || next.length > MAX_BIO}
        aria-label={t('actions.save')}
      >
        <Check size={14} aria-hidden />
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label={t('actions.cancel')}
        onClick={() => setDraft(null)}
      >
        <X size={14} aria-hidden />
      </button>
    </form>
  );
}
