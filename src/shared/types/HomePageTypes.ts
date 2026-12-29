import type {
  AnimeInfo,
  SpotlightAnime,
  TrendingAnime,
  ScheduleAnime,
} from './GlobalAnimeTypes';

export interface HomePageResponse {
  success: boolean;
  results: {
    spotlights: SpotlightAnime[];
    trending: TrendingAnime[];
    today: {
      schedule: ScheduleAnime[];
    };
    movies?: AnimeInfo[];
    ranked?: AnimeInfo[];
    topAiring: AnimeInfo[];
    mostFavorite: AnimeInfo[];
    latestCompleted: AnimeInfo[];
    latestEpisode: AnimeInfo[];
    genres: string[];
  };
}
