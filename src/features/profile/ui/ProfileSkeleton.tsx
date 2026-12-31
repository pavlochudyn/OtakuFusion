import type { CSSProperties } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import type { Pane } from './ProfileCache';
import '../achievements/awards.scss';
import './ViewerLibrary.scss';
import './profile-skeleton.scss';

// The skeletons reuse the layout classes of the real blocks, so every bone stands
// exactly where its element appears and nothing moves when the data arrives.

/** One placeholder. Width and height match the element it stands for. */
function Bone({
  w,
  h = 12,
  kind,
}: {
  w: CSSProperties['width'];
  h?: CSSProperties['height'];
  kind?: 'round' | 'control' | 'end';
}) {
  return (
    <em
      className={kind ? `bone bone--${kind}` : 'bone'}
      style={{ width: w, height: h }}
    />
  );
}

function times<T>(count: number, render: (index: number) => T) {
  return Array.from({ length: count }, (_, i) => render(i));
}
const words = [92, 118, 84, 76, 104, 66];
const word = (i: number) => words[i % words.length];

function PanelHead({ w = 120, side }: { w?: number; side?: number }) {
  return (
    <h2>
      <Bone w={w} h={18} />
      {side && <Bone w={side} />}
    </h2>
  );
}

/** Avatar, name, bio, buttons and tabs. */
export function IdentitySkeleton() {
  return (
    <div className="profile-bones" aria-hidden>
      <div className="profile-hero">
        <div className="profile-hero__avatar bone--avatar" />
        <div className="profile-hero__meta">
          <Bone w="min(190px, 90%)" h={32} />
          <Bone w="min(130px, 70%)" h="var(--way-control-sm)" kind="control" />
        </div>
        <div className="identity-actions">
          <Bone w={121} h="var(--way-control)" kind="control" />
          <Bone w={46} h="var(--way-control)" kind="control" />
          <Bone w={90} h="var(--way-control)" kind="control" />
        </div>
      </div>
      <div className="bones-tabs">
        {[88, 70, 112].map((w) => (
          <Bone key={w} w={w} h="var(--way-control)" kind="control" />
        ))}
      </div>
    </div>
  );
}

/** Completion ring and the five list statuses. */
export function ListStatusSkeleton() {
  return (
    <div aria-hidden>
      <div className="completion bone--ring">
        <div>
          <Bone w={44} h={18} />
          <Bone w={52} h={9} />
        </div>
      </div>
      <div>
        {times(5, (i) => (
          <span key={i}>
            <Bone w={8} h={8} kind="round" />
            <Bone w={word(i)} />
            <Bone w={24} h={14} kind="end" />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Poster with its score and bookmark, a title and one line of facts. */
export function CardBone({ status = false }: { status?: boolean }) {
  return (
    <div
      className={status ? 'card-bone card-bone--status' : 'card-bone'}
      aria-hidden
    >
      <div className="card-bone__cover">
        <Bone w={62} h={24} />
        <Bone w={36} h={36} />
      </div>
      <Bone w="88%" h={13} />
      <Bone w="56%" h={13} />
      <Bone w="72%" h={11} />
      {status && (
        <>
          <Bone w="64%" h={11} />
          <Bone w={118} h="var(--way-control)" kind="control" />
        </>
      )}
    </div>
  );
}

export function PicksSkeleton() {
  return (
    <section className="profile-panel board-picks profile-bones" aria-hidden>
      <PanelHead w={76} side={140} />
      <div className="profile-picks">
        {times(5, (i) => (
          <CardBone key={i} />
        ))}
      </div>
    </section>
  );
}

function StatsBones() {
  return (
    <div className="way-board">
      <section className="profile-panel watch-summary">
        <PanelHead w={134} side={74} />
        {times(4, (i) => (
          <div key={i}>
            <Bone w={16} h={16} />
            <Bone w={word(i)} />
            <Bone w={18} h={14} kind="end" />
          </div>
        ))}
      </section>
      <section className="profile-panel week-summary">
        <PanelHead w={98} side={62} />
        <strong className="bones-number">
          <Bone w={22} h={28} />
          <Bone w={52} />
        </strong>
        <div className="bones-week">
          {times(7, (i) => (
            <span key={i}>
              <Bone w={32} h={3} />
              <Bone w={22} h={10} />
            </span>
          ))}
        </div>
      </section>
      <section className="profile-heatmap">
        <div className="profile-heatmap__header">
          <PanelHead w={118} />
        </div>
        <div className="profile-heatmap__body">
          <div className="profile-heatmap__day-labels">
            {times(7, (i) => (
              <span key={i} className="profile-heatmap__day-label">
                <Bone w={24} h={i % 2 ? 9 : 0} />
              </span>
            ))}
          </div>
          <div className="profile-heatmap__weeks">
            {times(20, (i) => (
              <div key={i} className="profile-heatmap__week">
                {times(7, (day) => (
                  <em key={day} className="bone bones-cell" />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="profile-heatmap__legend">
          <Bone w={26} h={10} />
          <div className="profile-heatmap__legend-scale">
            {times(6, (i) => (
              <Bone key={i} w={11} h={11} />
            ))}
          </div>
          <Bone w={28} h={10} />
          <Bone w={66} h={10} kind="end" />
        </div>
      </section>
      <section className="profile-panel list-summary">
        <PanelHead w={82} side={56} />
        <ListStatusSkeleton />
      </section>
      <section className="profile-panel">
        <PanelHead w={64} />
        <div className="bones-chips">
          {times(5, (i) => (
            <Bone key={i} w={word(i)} h={52} kind="control" />
          ))}
        </div>
        <Bone w="100%" h={7} />
      </section>
      <section className="profile-panel">
        <PanelHead w={70} />
        {times(2, (i) => (
          <div key={i} className="bones-event">
            <Bone w={48} h={68} />
            <div>
              <Bone w="86%" />
              <Bone w="58%" />
            </div>
            <Bone w={36} h={10} />
          </div>
        ))}
      </section>
      <section className="profile-panel board-favorites">
        <PanelHead w={76} side={58} />
        <div className="bones-cards">
          {times(5, (i) => (
            <CardBone key={i} />
          ))}
        </div>
      </section>
    </div>
  );
}

function MedalBone() {
  return (
    <div className="award-cell">
      <div className="award">
        <Bone w={72} h={72} kind="round" />
        <Bone w={84} h={13} />
        <Bone w={66} h={10} />
        <Bone w={38} h={10} />
      </div>
    </div>
  );
}

function AwardsBones() {
  return (
    <section className="awards">
      <div className="award-overview">
        <div className="award-total">
          <h2>
            <Bone w={18} h={18} />
            <Bone w={140} h={18} />
          </h2>
          <Bone w={130} h={38} />
          <Bone w="100%" h={6} />
          <Bone w={190} h={11} />
        </div>
        <div>
          <div className="award-tabs">
            <Bone w={76} h="var(--way-control)" kind="control" />
            <Bone w={76} h="var(--way-control)" kind="control" />
          </div>
          <div className="award-highlights">
            {times(4, (i) => (
              <MedalBone key={i} />
            ))}
          </div>
        </div>
      </div>
      <div className="award-tools">
        <Bone w="min(100%, 520px)" h={44} kind="control" />
        <Bone w="min(100%, 280px)" h={44} kind="control" />
      </div>
      {times(2, (group) => (
        <section key={group}>
          <h3>
            <Bone w={110} h={18} />
            <Bone w={34} h={11} />
          </h3>
          <div className="award-grid">
            {times(8, (i) => (
              <MedalBone key={i} />
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}

function FacetBones({ rows, wide }: { rows: number; wide?: boolean }) {
  return (
    <div className="bones-facet">
      {!wide && <Bone w={58} h={13} />}
      <div className={wide ? 'bones-pairs' : 'bones-chips'}>
        {times(rows, (i) => (
          <Bone
            key={i}
            w={wide ? '100%' : word(i) * 0.75}
            h={wide ? 40 : 30}
            kind="control"
          />
        ))}
      </div>
    </div>
  );
}

export function ShelfSkeleton() {
  const { t } = useTranslation('common');
  return (
    <div
      className="shelf-grid profile-bones"
      role="status"
      aria-busy="true"
      aria-label={t('lists.loading')}
    >
      <aside aria-hidden="true">
        <FacetBones rows={6} wide />
        <FacetBones rows={5} />
        <FacetBones rows={14} />
      </aside>
      <div className="av-saved-grid">
        {times(12, (i) => (
          <CardBone key={i} status />
        ))}
      </div>
    </div>
  );
}

function LibraryBones({ pane, body }: { pane: Pane; body: boolean }) {
  return (
    <div className="av-library embedded">
      {!body && (
        <>
          <header>
            <Bone w={170} h={40} />
            <Bone w={76} h={14} />
          </header>
          <div className="bones-tabs">
            {[84, 158, 112].map((w) => (
              <Bone key={w} w={w} h="var(--way-control)" kind="control" />
            ))}
          </div>
        </>
      )}
      <div className="av-library-tools">
        <Bone w="min(440px, 60%)" h="var(--way-control)" kind="control" />
        <Bone w={132} h="var(--way-control)" kind="control" />
      </div>
      {pane === 'lists' ? (
        <ShelfSkeleton />
      ) : (
        <>
          <p>
            <Bone w={104} />
          </p>
          <div
            className={pane === 'history' ? 'av-history-grid' : 'av-saved-grid'}
          >
            {times(8, (i) =>
              pane === 'history' ? (
                <div key={i} className="card-bone card-bone--wide">
                  <div className="card-bone__cover" />
                  <Bone w="80%" h={13} />
                  <Bone w="46%" h={11} />
                </div>
              ) : (
                <CardBone key={i} />
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ProfileSkeleton({
  pane,
  body = false,
}: {
  pane: Pane;
  body?: boolean;
}) {
  const { t } = useTranslation('common');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('profile.loading')}
      className="profile-bones"
    >
      {pane === 'stats' ? (
        <StatsBones />
      ) : pane === 'awards' ? (
        <AwardsBones />
      ) : (
        <LibraryBones pane={pane} body={body} />
      )}
    </div>
  );
}
