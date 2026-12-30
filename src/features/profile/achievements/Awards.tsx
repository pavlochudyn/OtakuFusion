'use client';
import { useRef, useState } from 'react';
import { Search, Trophy } from 'lucide-react';
import { AwardTile } from './AwardTile';
import { useAwardCard } from './useAwardCard';
import { groups, isHidden, useAwardText, type Award } from './useAwardText';
import './awards.scss';

export function Awards({
  items,
  offline,
}: {
  items: Award[];
  offline: boolean;
}) {
  const { tr, name } = useAwardText();
  const [filter, setFilter] = useState(-1),
    [query, setQuery] = useState(''),
    [next, setNext] = useState(false);
  const root = useRef<HTMLElement>(null);
  const { open, toggle, close } = useAwardCard(root);
  const earned = items.filter((x) => x.level);
  const full = items.filter((x) => x.level === x.steps.length);
  const total = items.reduce((sum, x) => sum + x.steps.length, 0);
  const score = items.reduce((sum, x) => sum + x.level, 0);
  const highlights = (
    next
      ? items
          .filter((x) => !isHidden(x) && x.level < x.steps.length)
          .sort(
            (a, b) => b.ratio - a.ratio || a.goal - a.value - (b.goal - b.value)
          )
      : earned.sort((a, b) => b.date - a.date)
  ).slice(0, 4);
  const visible = items.filter(
    (x) =>
      (filter === -1 || x.group === filter) &&
      name(x).toLowerCase().includes(query.trim().toLowerCase())
  );
  function tile(x: Award, mini = false) {
    const key = (mini ? 'top-' : 'all-') + x.id;
    return (
      <AwardTile
        key={x.id}
        award={x}
        offline={offline}
        mini={mini}
        recent={mini && !next}
        side={open?.key === key ? open.side : undefined}
        onToggle={(button) => toggle(key, button)}
      />
    );
  }
  return (
    <section className="awards" ref={root}>
      <div className="award-overview">
        <div className="award-total">
          <h2>
            <Trophy size={18} />
            {tr('Overall progress|Загальний прогрес|Gesamtfortschritt')}
          </h2>
          <div>
            <strong>{score}</strong> / {total} {tr('levels|рівнів|Stufen')}
          </div>
          <progress
            value={score}
            max={total}
            aria-label={tr('Levels|Рівні|Stufen')}
          />
          <small>
            {tr('Unlocked|Відкрито|Freigeschaltet')} {earned.length} /{' '}
            {items.length} · {tr('Maxed out|На максимумі|Maximal')}{' '}
            {full.length}
          </small>
        </div>
        <div>
          <div className="award-tabs">
            {['Latest|Останні|Neueste', 'Closest|Найближчі|Nächste'].map(
              (s, i) => (
                <button
                  key={s}
                  aria-pressed={next === !!i}
                  onClick={() => {
                    setNext(!!i);
                    close();
                  }}
                >
                  {tr(s)}
                </button>
              )
            )}
          </div>
          <div className="award-highlights">
            {highlights.map((x) => tile(x, true))}
            {!highlights.length && (
              <small>
                {tr(
                  'All levels unlocked|Відкрито всі рівні|Alle Stufen erreicht'
                )}
              </small>
            )}
          </div>
        </div>
      </div>
      <div className="award-tools">
        <div className="award-tabs">
          {['All|Усі|Alle', ...groups].map((s, i) => (
            <button
              key={s}
              aria-pressed={filter === i - 1}
              onClick={() => setFilter(i - 1)}
            >
              {tr(s)}
            </button>
          ))}
        </div>
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label={tr(
              'Search achievements|Пошук досягнень|Erfolge suchen'
            )}
            placeholder={tr(
              'Search achievements|Пошук досягнень|Erfolge suchen'
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="award-list">
        {!visible.length && (
          <p role="status">
            {tr('No matches|Нічого не знайдено|Keine Treffer')}
          </p>
        )}
        {groups.map((g, i) => {
          const rows = visible.filter((x) => x.group === i);
          if (!rows.length) return null;
          return (
            <section key={g}>
              <h3>
                {tr(g)}{' '}
                <small>
                  {rows.filter((x) => x.level).length} / {rows.length}
                </small>
              </h3>
              <div className="award-grid">{rows.map((x) => tile(x))}</div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
