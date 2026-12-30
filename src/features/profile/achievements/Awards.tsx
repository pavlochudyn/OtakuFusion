'use client';
import { useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import {
  Play,
  Flag,
  Clock,
  Globe,
  Flame,
  Heart,
  Star,
  Bookmark,
  MessageCircle,
  Feather,
  User,
  Calendar,
  CalendarDays,
  Bell,
  Link2,
  Moon,
  Gem,
  Mountain,
  Search,
  Trophy,
  HelpCircle,
  Check,
  type LucideIcon,
} from 'lucide-react';
import type { evaluate } from './levels';
import './awards.scss';
type Items = ReturnType<typeof evaluate>['items'];
const icons: Record<string, LucideIcon> = {
  play: Play,
  finish: Flag,
  time: Clock,
  world: Globe,
  marathon: Flame,
  favorite: Heart,
  rate: Star,
  plan: Bookmark,
  comments: MessageCircle,
  reviews: Feather,
  bio: User,
  age: Calendar,
  days: CalendarDays,
  alerts: Bell,
  link: Link2,
  night: Moon,
  perfect: Gem,
  long: Mountain,
};
const groups = [
  'Watching|Перегляд|Wiedergabe',
  'Community|Спільнота|Community',
  'On Aniway|На сайті|Auf Aniway',
  'Secret|Секретні|Geheim',
  'Titles|Тайтли|Titel',
];
export function Awards({ items, offline }: { items: Items; offline: boolean }) {
  const { i18n } = useTranslation('common');
  const lang = i18n.language?.split('-')[0];
  const tr = (s: string) =>
    s.split('|')[lang === 'uk' ? 1 : lang === 'de' ? 2 : 0] ?? s;
  const [filter, setFilter] = useState(-1),
    [query, setQuery] = useState(''),
    [next, setNext] = useState(false),
    [selected, select] = useState('');
  const hidden = (x: Items[number]) => x.group === 3 && !x.level;
  const name = (x: Items[number]) =>
    hidden(x) ? '???' : x.group === 4 ? x.name : tr(x.name);
  const earned = items.filter((x) => x.level);
  const full = items.filter((x) => x.level === x.steps.length);
  const total = items.reduce((sum, x) => sum + x.steps.length, 0);
  const score = items.reduce((sum, x) => sum + x.level, 0);
  const highlights = (
    next
      ? items
          .filter((x) => !hidden(x) && x.level < x.steps.length)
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
  function tile(x: Items[number], mini = false) {
    const secret = hidden(x);
    const Icon = secret ? HelpCircle : icons[x.id];
    const unknown = offline && ['comments', 'reviews'].includes(x.id);
    const detail = selected === x.id;
    const limit = x.steps.length;
    const progress = secret
      ? tr(groups[3])
      : unknown
        ? tr('Unavailable|Недоступно|Nicht verfügbar')
        : tr(x.unit) + ' · ' + x.value + ' / ' + x.goal;
    const caption =
      mini && !next
        ? new Date(x.date).toLocaleDateString(lang, {
            day: 'numeric',
            month: 'short',
          })
        : progress;
    return (
      <button
        key={x.id}
        type="button"
        className="award"
        data-earned={!!x.level}
        aria-pressed={detail}
        onClick={() => select(detail ? '' : x.id)}
      >
        <span
          className="medal"
          style={{
            background:
              'conic-gradient(var(--of-accent) ' +
              (secret ? 0 : x.ratio * 100) +
              '%,var(--of-border) 0)',
          }}
        >
          <span>
            {Icon ? (
              <Icon size={mini ? 20 : 24} strokeWidth={1.65} />
            ) : x.poster ? (
              <span
                className="art"
                style={{
                  backgroundImage: 'url("' + encodeURI(x.poster) + '")',
                }}
              />
            ) : (
              <b>
                {x.name
                  .split(' ')
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join('')}
              </b>
            )}
          </span>
          {!!x.level && (
            <em>{x.level === limit ? <Check size={12} /> : x.level}</em>
          )}
        </span>
        <strong>{name(x)}</strong>
        <small>{caption}</small>
        {detail && (
          <small className="steps">
            {secret
              ? tr(
                  'Keep exploring Aniway|Продовжуй досліджувати Aniway|Entdecke Aniway weiter'
                )
              : tr('Levels|Рівні|Stufen') + ' · ' + x.steps.join(' / ')}
          </small>
        )}
      </button>
    );
  }
  return (
    <section className="awards">
      <div className="award-overview">
        <div className="award-total">
          <h2>
            <Trophy size={18} />
            {tr('Achievements|Досягнення|Erfolge')}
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
                  onClick={() => setNext(!!i)}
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
      {!visible.length && (
        <p role="status">{tr('No matches|Нічого не знайдено|Keine Treffer')}</p>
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
    </section>
  );
}
