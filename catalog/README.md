# OtakuFusion catalog v1

Run from the repository root with Node 24. Accounts and playback history stay in MongoDB. This catalog is independent of the current website data loader.

## Local development (PowerShell)

```powershell
$env:CATALOG_LOCAL='1'
npm run catalog -- 1535 16498 154587
npm run dev
```

Open /developers and run a request. Stop the dev server before using the CLI on the same local PGlite directory. The local database is ignored by Git.

## PostgreSQL

Set CATALOG_DATABASE_URL in the CLI environment to a dedicated TLS-enabled database URL. Unset CATALOG_LOCAL. Run npm run catalog with no IDs to initialize the tables, then pass space-separated AniList IDs to insert or refresh selected records. Use a separate read-only database role for the Next.js runtime with SELECT on of_anime and of_episode_tracks. Never expose the URL to the browser. The CLI reads shell environment variables, not .env files.

Imports are manual. Only sync metadata you have permission to store and distribute. No catalog mirroring or scheduled jobs. AniList supplies core data. AniHub adds Ukrainian fields only on exact IDs. Missing matches preserve previous data. A failed core import stops the batch. Re-run safely after the provider's retry interval. Internal IDs may have gaps. Schedule results reflect the last import. No media URLs or user records are stored. Track observations require a separate trusted writer and are not inferred from metadata.

GET /api/v1/anime, /anime/{id}, /anime/{id}/tracks, /teams, /genres and /schedule share the /api/v1 prefix. See /developers for filters and errors. The API is same-origin by default. Configure rate limits at the hosting edge before public rollout.
