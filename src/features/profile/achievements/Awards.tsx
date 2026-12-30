'use client';
import { useEffect, useRef, useState } from 'react';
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
    [open, setOpen] = useState<{ key: string; side: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const opened = open?.key;
  useEffect(() => {
    if (!opened) return;
    const outside = (e: PointerEvent) => {
      const cell = root.current?.querySelector('.award-cell:has(.award-card)');
      if (!cell?.contains(e.target as Node)) setOpen(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [opened]);
  // The card floats over the page, so pick the side where it has room.
  function toggle(key: string, button: HTMLElement) {
    if (opened === key) return setOpen(null);
    const area = root.current!.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    const x =
      middle - 148 < area.left
        ? 'start'
        : middle + 148 > area.right
          ? 'end'
          : 'center';
    const y =
      box.bottom + 220 > window.innerHeight && box.top > 300
        ? 'above'
        : 'below';
    setOpen({ key, side: x + ' ' + y });
  }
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
    const key = (mini ? 'top-' : 'all-') + x.id;
    const detail = opened === key;
    const limit = x.steps.length;
    const full = x.level === limit;
    const unit = secret ? tr(groups[3]) : tr(x.unit);
    const progress = secret
      ? '—'
      : unknown
        ? tr('Unavailable|Недоступно|Nicht verfügbar')
        : full
          ? x.value.toLocaleString(lang)
          : x.value.toLocaleString(lang) + ' / ' + x.goal.toLocaleString(lang);
    const caption =
      mini && !next
        ? new Date(x.date).toLocaleDateString(lang, {
            day: 'numeric',
            month: 'short',
          })
        : progress;
    return (
      <div key={x.id} className="award-cell">
        <button
          type="button"
          className="award"
          data-earned={!!x.level}
          aria-expanded={detail}
          onClick={(e) => toggle(key, e.currentTarget)}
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
            {!!x.level && <em>{full ? <Check size={12} /> : x.level}</em>}
          </span>
          <strong title={name(x)}>{name(x)}</strong>
          <small title={unit}>{unit}</small>
          <small className="count">{caption}</small>
        </button>
        {detail && (
          <div className="award-card" data-side={open?.side} role="status">
            <strong>{name(x)}</strong>
            {secret ? (
              <p>
                {tr(
                  'Keep exploring Aniway|Продовжуй досліджувати Aniway|Entdecke Aniway weiter'
                )}
              </p>
            ) : (
              <>
                <p>
                  {unit} <b>{progress}</b>
                </p>
                <small>{tr('Levels|Рівні|Stufen')}</small>
                <ol>
                  {x.steps.map((step, i) => (
                    <li key={step} data-done={i < x.level}>
                      {i < x.level && <Check size={12} aria-hidden />}
                      {step.toLocaleString(lang)}
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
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
                    setOpen(null);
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
