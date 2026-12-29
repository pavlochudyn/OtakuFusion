import type { TvInfo } from './GlobalAnimeTypes';

export interface AnimeSearchItems {
  id: string;
  year?: number | null;
  score?: number | null;
  teams?: string[];
  titleUk?: string | null;
  data_id: number;
  poster: string;
  title: string;
  japanese_title: string;
  tvInfo: TvInfo;
}
