import { useTranslation } from '@/i18n/useTranslation';
import type { Pane } from './ProfileCache';
import './profile-skeleton.scss';
function blocks(count: number) {
  return Array.from({ length: count }, (_, i) => <i key={i} />);
}
export function ProfileSkeleton({
  pane,
  body = false,
}: {
  pane: Pane;
  body?: boolean;
}) {
  const { t } = useTranslation('common');
  const cards = pane === 'lists' || pane === 'history' || pane === 'favorites';
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('profile.loading')}
      className={'profile-bones bones-' + pane}
    >
      {pane === 'stats' ? (
        <div className="way-board">
          {Array.from({ length: 6 }, (_, i) => (
            <section key={i}>{blocks(i === 2 ? 2 : 5)}</section>
          ))}
          <section>{blocks(2)}</section>
        </div>
      ) : (
        <>
          {!body && <div className="bones-head">{blocks(cards ? 3 : 2)}</div>}
          <div className="bones-grid">{blocks(cards ? 8 : 14)}</div>
        </>
      )}
    </div>
  );
}
export function PanelSkeleton() {
  return (
    <div className="profile-bones bones-panel" aria-busy="true">
      {blocks(3)}
    </div>
  );
}

export function CardBone() {
  return (
    <div className="shelf-bone" aria-hidden="true">
      <i />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
export function ShelfSkeleton() {
  const { t } = useTranslation('common');
  return (
    <div
      className="shelf-grid"
      role="status"
      aria-busy="true"
      aria-label={t('lists.loading')}
    >
      <aside aria-hidden="true">
        <div className="status-bone" />
        <div className="facet-bone" />
        <div className="facet-bone" />
      </aside>
      <div className="av-saved-grid">
        {Array.from({ length: 15 }, (_, i) => (
          <CardBone key={i} />
        ))}
      </div>
    </div>
  );
}
