import type { Metadata } from 'next';

interface BuildWatchPageMetadataInput {
  title: string;
  titleUk?: string | null;
  description?: string;
  poster?: string;
  episodeLabel?: string;
}

export function buildWatchPageMetadata({
  title,
  titleUk,
  description,
  poster,
  episodeLabel,
}: BuildWatchPageMetadataInput): Metadata {
  const local = titleUk?.trim();
  const name = local && local !== title ? `${local} (${title})` : title;
  const pageTitle = `${name}${episodeLabel ?? ''}`;
  const trimmedDescription = description?.trim().slice(0, 200);
  const posterUrl = poster?.trim();
  const images = posterUrl
    ? [{ url: posterUrl, alt: `${title} poster` }]
    : undefined;

  return {
    title: pageTitle,
    description: trimmedDescription || undefined,
    openGraph: {
      title: pageTitle,
      description: trimmedDescription || undefined,
      type: 'video.tv_show',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: trimmedDescription || undefined,
      images: posterUrl ? [posterUrl] : undefined,
    },
  };
}
