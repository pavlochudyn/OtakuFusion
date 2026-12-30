'use client';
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
  HelpCircle,
  Check,
  type LucideIcon,
} from 'lucide-react';
import { groups, isHidden, useAwardText, type Award } from './useAwardText';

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

export function AwardTile({
  award: x,
  offline,
  recent,
  mini = false,
  side,
  onToggle,
}: {
  award: Award;
  offline: boolean;
  /** Show the date instead of the progress. */ recent?: boolean;
  mini?: boolean;
  /** Set while the details are open. */ side?: string;
  onToggle: (button: HTMLElement) => void;
}) {
  const { lang, tr, name } = useAwardText();
  const secret = isHidden(x);
  const Icon = secret ? HelpCircle : icons[x.id];
  const unknown = offline && ['comments', 'reviews'].includes(x.id);
  const detail = side !== undefined;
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
  const caption = recent
    ? new Date(x.date).toLocaleDateString(lang, {
        day: 'numeric',
        month: 'short',
      })
    : progress;
  return (
    <div className="award-cell">
      <button
        type="button"
        className="award"
        data-earned={!!x.level}
        aria-expanded={detail}
        onClick={(e) => onToggle(e.currentTarget)}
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
        <div className="award-card" data-side={side} role="status">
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
