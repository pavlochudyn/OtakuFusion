'use client';
import { useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import { WaySelect } from '@/components/ui/WaySelect';

type Draft = { body: string; spoiler: boolean; rating: number | null };

/** Clears itself only after the comment has been saved. */
export function CommentForm({
  busy,
  onPost,
}: {
  busy: boolean;
  onPost: (draft: Draft) => Promise<boolean>;
}) {
  const { t } = useTranslation('common');
  const [body, write] = useState(''),
    [rating, rate] = useState(''),
    [spoiler, hide] = useState(false);
  async function post() {
    if (!body.trim()) return;
    const saved = await onPost({
      body: body.trim(),
      spoiler,
      rating: rating ? Number(rating) : null,
    });
    if (!saved) return;
    write('');
    rate('');
    hide(false);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void post();
      }}
    >
      <textarea
        required
        disabled={busy}
        maxLength={2000}
        aria-label={t('community.write')}
        placeholder={t('community.write')}
        value={body}
        onChange={(e) => write(e.target.value)}
      />
      <footer>
        <label>
          <input
            type="checkbox"
            checked={spoiler}
            onChange={(e) => hide(e.target.checked)}
          />
          {t('community.spoiler')}
        </label>
        <WaySelect
          label={t('community.review')}
          value={rating}
          onChange={rate}
          options={[
            { value: '', label: t('community.comment') },
            ...Array.from({ length: 10 }, (_, i) => ({
              value: String(10 - i),
              label: t('community.review') + ' · ' + (10 - i) + '/10',
            })),
          ]}
        />
        <button type="submit" disabled={busy || !body.trim()}>
          {t('community.post')}
        </button>
      </footer>
    </form>
  );
}
