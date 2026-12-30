'use client';
import { scopeKey, progressReady } from '@/features/watch/lib/progress-owner';

import { useEffect, useId, useMemo, useSyncExternalStore } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CONTINUE_WATCHING_STORAGE_KEY,
  parseContinueWatchingList,
} from '@/features/watch/lib/continue-watching-list';

import 'swiper/css';
import 'swiper/css/navigation';
import './ContinueWatchingSection.scss';
import { useTranslation } from '@/i18n/useTranslation';

import { ResumeBone } from './ResumeBone';
import { ContinueWatchingCard } from './ContinueWatchingCard';

const STORAGE_KEY = CONTINUE_WATCHING_STORAGE_KEY;
/** Must match gap in ContinueWatchingSection.scss until `swiper-initialized`. */
const SPACE_BETWEEN_SLIDES = 12;

function readProgress() {
  try {
    if (!progressReady()) return null;
    return localStorage.getItem(scopeKey(STORAGE_KEY)) ?? '[]';
  } catch {
    return '[]';
  }
}
function subscribe(refreshList: () => void) {
  window.addEventListener('continueWatchingUpdated', refreshList);
  window.addEventListener('storage', refreshList);
  return () => {
    window.removeEventListener('continueWatchingUpdated', refreshList);
    window.removeEventListener('storage', refreshList);
  };
}
export function ContinueWatchingSection() {
  const raw = useSyncExternalStore(subscribe, readProgress, () => null);
  const list = useMemo(() => parseContinueWatchingList(raw), [raw]);
  const reactId = useId().replace(/:/g, '');
  const prevNavId = `cw-swiper-prev-${reactId}`;
  const nextNavId = `cw-swiper-next-${reactId}`;
  const navigation = useMemo(
    () => ({
      prevEl: `#${prevNavId}`,
      nextEl: `#${nextNavId}`,
    }),
    [prevNavId, nextNavId]
  );

  const { t } = useTranslation('common');

  const visible = list.length > 0;
  useEffect(() => {
    if (raw === null) return;
    document.documentElement.dataset.resumeRow = visible ? '1' : '0';
    try {
      sessionStorage.setItem('way:resume-row', visible ? '1' : '0');
    } catch {
      /* Storage disabled */
    }
  }, [visible, raw]);
  if (raw === null) return <ResumeBone />;
  if (!visible) return null;

  return (
    <section className="continue-watching-section w-full px-[var(--way-gutter)]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-title text-brand-text-primary">
          {t('home.continueWatching')}
        </h2>
      </div>
      <div className="continue-watching-slider relative overflow-hidden">
        <button
          id={nextNavId}
          type="button"
          className="continue-watching-nav continue-watching-nav--right"
          aria-label={t('actions.next')}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
        <button
          id={prevNavId}
          type="button"
          className="continue-watching-nav continue-watching-nav--left"
          aria-label={t('actions.previous')}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <Swiper
          modules={[Navigation]}
          slidesPerView="auto"
          spaceBetween={SPACE_BETWEEN_SLIDES}
          grabCursor
          watchOverflow
          navigation={navigation}
          className="continue-watching-swiper"
        >
          {list.map((item) => (
            <SwiperSlide
              key={`${item.id}-${item.episodeId}`}
              className="!w-[200px] shrink-0 sm:!w-[220px] md:!w-[240px]"
            >
              <ContinueWatchingCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
