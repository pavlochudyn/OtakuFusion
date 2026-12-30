'use client';
import { useSyncExternalStore } from 'react';
import { scopeKey } from '@/features/watch/lib/progress-owner';

import { Collection, FavoriteShelf, Recommendations } from './Shelf';
import { ContinueWatchingSection } from '@/features/watch/ui/ContinueWatchingSection/ContinueWatchingSection';
import { ProfileSkeleton } from './ProfileSkeleton';
import { useAuth } from '@/context/AuthContext';
import { useProfileDashboard } from '../hooks/useProfileDashboard';
import { ProfileActivityFeed } from './ProfileActivityFeed';
import { ProfileGenreOverview } from './ProfileGenreOverview';
import { ProfileHeatmap } from './ProfileHeatmap';
import { Flame, MonitorPlay, CalendarDays, Clapperboard } from 'lucide-react';
import { format } from 'date-fns';

function listenTime(update: () => void) {
  window.addEventListener('continueWatchingUpdated', update);
  window.addEventListener('watchActivityUpdated', update);
  return () => {
    window.removeEventListener('continueWatchingUpdated', update);
    window.removeEventListener('watchActivityUpdated', update);
  };
}
export function ProfileDashboard() {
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
    peak = Math.max(1, ...days.map((d) => d.count)),
    stats = dashboard.stats;
  return (
    <>
      <div className="way-board">
        <section className="profile-panel watch-summary">
          <h2>
            Watching activity <small>{minutes} min played</small>
          </h2>
          {(
            [
              [MonitorPlay, 'Anime watched', stats.totalAnime],
              [Clapperboard, 'Episodes watched', stats.episodesWatched],
              [CalendarDays, 'Active days', stats.daysWatched],
              [Flame, 'Day streak', stats.currentStreak],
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
            Weekly pace <small>Last 7 days</small>
          </h2>
          <strong>
            {days.reduce((n, d) => n + d.count, 0)} <small>episodes</small>
          </strong>
          <div>
            {days.map((d) => (
              <span
                key={d.dateKey}
                title={d.dateKey + ' · ' + d.count + ' episodes'}
              >
                <i style={{ height: Math.max(3, (60 * d.count) / peak) }} />
                {format(new Date(d.dateKey + 'T12:00:00'), 'EEE')}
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
