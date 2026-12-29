CREATE TABLE IF NOT EXISTS of_anime (
 id serial PRIMARY KEY,
 anilist_id integer UNIQUE NOT NULL CHECK(anilist_id>0),
 mal_id integer,
 anihub_id integer UNIQUE,
 title_en text NOT NULL,
 title_romaji text,
 title_native text,
 title_uk text,
 year integer,
 format text,
 status text,
 episodes integer CHECK(episodes>=0),
 genres text[] NOT NULL DEFAULT '{}',
 teams text[] NOT NULL DEFAULT '{}',
 has_ukrainian_content boolean,
 poster text,
 score integer,
 next_airing timestamptz,
 next_episode integer,
 synced_at timestamptz NOT NULL DEFAULT now(),
 uk_synced_at timestamptz
);
CREATE INDEX IF NOT EXISTS of_anime_mal ON of_anime(mal_id);
CREATE INDEX IF NOT EXISTS of_anime_air ON of_anime(next_airing);
CREATE TABLE IF NOT EXISTS of_episode_tracks (
 anime_id integer REFERENCES of_anime ON DELETE CASCADE,
 episode integer CHECK(episode>0),
 lang text CHECK(lang IN ('en','ja','uk')),
 kind text CHECK(kind IN ('audio','subtitles')),
 provider text,
 team text DEFAULT '',
 state text NOT NULL CHECK(state IN ('available','failed','unknown')),
 checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(anime_id, episode, lang, kind, provider, team)
);
