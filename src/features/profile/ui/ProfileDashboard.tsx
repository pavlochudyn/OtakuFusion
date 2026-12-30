'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { useSyncExternalStore } from 'react';
import { scopeKey } from '@/features/watch/lib/progress-owner';

import { Collection } from './shelf/Collection';
import { FavoriteShelf } from './shelf/FavoriteShelf';
import { Recommendations } from './shelf/Recommendations';
import { ContinueWatchingSection } from '@/features/watch/ui/ContinueWatchingSection/ContinueWatchingSection';
import { ProfileSkeleton } from './ProfileSkeleton';
import { useAuth } from '@/context/AuthContext';
import { useProfileDashboard } from '../hooks/useProfileDashboard';
import { ProfileActivityFeed } from './ProfileActivityFeed';
import { ProfileGenreOverview } from './ProfileGenreOverview';
import { ProfileHeatmap } from './ProfileHeatmap';
import { Flame, MonitorPlay, CalendarDays, Clapperboard } from 'lucide-react';

function listenTime(update: () => void) {
  window.addEventListener('continueWatchingUpdated', update);
  window.addEventListener('watchActivityUpdated', update);
  return () => {
    window.removeEventListener('continueWatchingUpdated', update);
    window.removeEventListener('watchActivityUpdated', update);
  };
}
export function ProfileDashboard() {
  const { t, i18n } = useTranslation('common');
  const minutes = useSyncExternalStore(
    listenTime,
    () =>
      Math.floor(Number(localStorage.getItem(scopeKey('seconds')) ?? 0) / 60),
    () => 0
  );
  const { user } = useAuth();
  const { dashboard, hydrated } = useProfileDashboard(Boolean(user));

  if (!user) return null;

  if (!hydrated) {
    return (
      <div className="profile-dashboard profile-dashboard--loading">
        <ProfileSkeleton pane="stats" />
      </div>
    );
  }

  const days = dashboard.heatmap.slice(-7),
    week = days.reduce((n, d) => n + d.count, 0),
    peak = Math.max(1, ...days.map((d) => d.count)),
    stats = dashboard.stats;
  return (
    <>
      <div className="way-board">
        <section className="profile-panel watch-summary">
          <h2>
            {t('profile.watching')}{' '}
            <small>{t('profile.minutes', { number: minutes })}</small>
          </h2>
          {(
            [
              [MonitorPlay, t('profile.animeWatched'), stats.totalAnime],
              [
                Clapperboard,
                t('profile.episodesWatched'),
                stats.episodesWatched,
              ],
              [CalendarDays, t('profile.activeDays'), stats.daysWatched],
              [Flame, t('profile.dayStreak'), stats.currentStreak],
            ] as const
          ).map(([Icon, label, count]) => (
            <div key={label}>
              <Icon size={16} />
              {label}
              <b>{count}</b>
            </div>
          ))}
        </section>
        <section className="profile-panel week-summary">
          <h2>
            {t('profile.weekly')} <small>{t('profile.lastWeek')}</small>
          </h2>
          <strong>
            {week}{' '}
            <small>
              {t('watch.episode', { count: week }).replace(/^\d+\s*/, '')}
            </small>
          </strong>
          <div>
            {days.map((d) => (
              <span
                key={d.dateKey}
                title={
                  d.dateKey + ' · ' + t('watch.episode', { count: d.count })
                }
              >
                <i style={{ height: Math.max(3, (60 * d.count) / peak) }} />
                {new Date(d.dateKey + 'T12:00:00').toLocaleDateString(
                  i18n.language,
                  { weekday: 'short' }
                )}
              </span>
            ))}
          </div>
        </section>
        <ProfileHeatmap cells={dashboard.heatmap} />
        <Collection />
        <ProfileGenreOverview genres={dashboard.genres} />
        <ProfileActivityFeed activity={dashboard.activity} />
        <FavoriteShelf />
        <Recommendations />
      </div>
      <ContinueWatchingSection />
    </>
  );
}
