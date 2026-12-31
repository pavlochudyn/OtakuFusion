export interface AniListTitle {
  romaji?: string | null;
  english?: string | null;
  native?: string | null;
}

export interface AniListCoverImage {
  extraLarge?: string | null;
  large?: string | null;
  medium?: string | null;
}

export interface AniListDate {
  year?: number | null;
  month?: number | null;
  day?: number | null;
}

export interface AniListMedia {
  /** Our catalog's short copy, sent while AniList is unavailable. */
  degraded?: boolean;
  trailer?: {
    id?: string | null;
    site?: string | null;
    thumbnail?: string | null;
  } | null;
  characters?: {
    nodes?: Array<{
      name?: { full?: string | null } | null;
      image?: { large?: string | null } | null;
    }> | null;
  } | null;
  type?: string | null;
  aniveyId?: number;
  titleUk?: string | null;
  teams?: string[];
  id: number;
  idMal?: number | null;
  title?: AniListTitle | null;
  description?: string | null;
  coverImage?: AniListCoverImage | null;
  bannerImage?: string | null;
  format?: string | null;
  duration?: number | null;
  status?: string | null;
  episodes?: number | null;
  averageScore?: number | null;
  popularity?: number | null;
  favourites?: number | null;
  isAdult?: boolean | null;
  seasonYear?: number | null;
  startDate?: AniListDate | null;
  genres?: string[] | null;
  synonyms?: string[] | null;
  studios?: {
    nodes?: Array<{ name?: string | null }> | null;
  } | null;
  nextAiringEpisode?: {
    airingAt?: number | null;
    episode?: number | null;
  } | null;
  /** Latest streaming episodes from AniList metadata (often Crunchyroll format "Episode N - …"). */
  streamingEpisodes?: Array<{
    thumbnail?: string | null;
    title?: string | null;
  } | null> | null;
  externalLinks?: Array<{
    url?: string | null;
    type?: string | null;
  } | null> | null;
  recommendations?: {
    nodes?: Array<{
      mediaRecommendation?: AniListMedia | null;
    }> | null;
  } | null;
  relations?: {
    edges?: Array<{
      relationType: string;
      node: { id: number; type: string };
    }> | null;
    nodes?: AniListMedia[] | null;
  } | null;
}

export interface AniListPageResponse {
  degraded?: boolean;
  pageInfo?: {
    currentPage?: number | null;
    lastPage?: number | null;
    hasNextPage?: boolean | null;
    total?: number | null;
    perPage?: number | null;
  } | null;
  media?: AniListMedia[] | null;
}

interface AniListGraphQLError {
  message?: string;
}

export interface AniListResponse<TData> {
  data?: TData;
  errors?: AniListGraphQLError[];
}

export interface AniListPageParams {
  page?: number;
  perPage?: number;
  sort?: string[];
  status?: string;
  format?: string;
  /** One genre, or several separated by commas. A title must have all of them. */
  genre?: string;
  /** 18+ titles: 'true' shows only them, 'false' hides them. */
  adult?: string;
  search?: string;
}

export interface AniListAiringScheduleItem {
  episode?: number | null;
  airingAt?: number | null;
  media?: AniListMedia | null;
}

export interface AniListAiringPageResponse {
  airingSchedules?: AniListAiringScheduleItem[] | null;
}
