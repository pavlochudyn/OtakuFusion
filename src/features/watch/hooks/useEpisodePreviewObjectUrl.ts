'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  PLAYBACK_PREVIEW_UPDATED_EVENT,
  episodePreviewKey,
  readEpisodePreviewBlob,
} from '@/features/watch/lib/playback-preview-store';

interface LoadedPreview {
  key: string;
  url: string;
}

export function useEpisodePreviewObjectUrl(
  animeId: string | undefined,
  episodeId: string | undefined,
): string | null {
  const trimmedAnimeId = animeId?.trim() ?? '';
  const trimmedEpisodeId = episodeId?.trim() ?? '';
  const previewKey =
    trimmedAnimeId && trimmedEpisodeId
      ? episodePreviewKey(trimmedAnimeId, trimmedEpisodeId)
      : null;

  const [loadedPreview, setLoadedPreview] = useState<LoadedPreview | null>(null);

  const objectUrl =
    previewKey && loadedPreview?.key === previewKey ? loadedPreview.url : null;

  useEffect(() => {
    if (!previewKey) return;

    let cancelled = false;
    let activeUrl: string | null = null;

    const load = async () => {
      const blob = await readEpisodePreviewBlob(previewKey);
      if (cancelled) return;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
        activeUrl = null;
      }
      if (!blob) {
        setLoadedPreview(null);
        return;
      }
      activeUrl = URL.createObjectURL(blob);
      setLoadedPreview({ key: previewKey, url: activeUrl });
    };

    void load();

    const onUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ animeId?: string; episodeId?: string }>).detail;
      if (detail?.animeId !== trimmedAnimeId || detail?.episodeId !== trimmedEpisodeId) return;
      void load();
    };

    window.addEventListener(PLAYBACK_PREVIEW_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(PLAYBACK_PREVIEW_UPDATED_EVENT, onUpdated);
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [previewKey, trimmedAnimeId, trimmedEpisodeId]);

  return objectUrl;
}
