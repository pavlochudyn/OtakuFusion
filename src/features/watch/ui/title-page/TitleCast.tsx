'use client';
import { useTranslation } from '@/i18n/useTranslation';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import { picture } from './picture';

export function TitleCast({
  characters,
}: {
  characters: NonNullable<AnimeData['characters']>;
}) {
  const { t } = useTranslation('common');
  return (
    <section className="av-card">
      <h2 className="av-title">{t('unified.cast')}</h2>
      <div className="av-cast">
        {characters.map((c) => (
          <div key={c.name}>
            <i style={picture(c.image, 96)} />
            {c.name}
          </div>
        ))}
      </div>
    </section>
  );
}
