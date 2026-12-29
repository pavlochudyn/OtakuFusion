# AniVey Web v2 architecture

## Decision
Keep one modular Next.js web app and one independently deployed AniVey API.
Use a backend for frontend (BFF) for web-specific composition. Keep media delivery
separate from catalog requests. Split services only when measured workloads require it.

## Request paths
- All catalog reads use src/lib/api/web-catalog.ts. The browser uses GET
  /api/anivey/catalog/{browse,search,title,schedule}. Server readers call the
  same resources directly at ANIVEY_API_URL/api/v1/web. The previous
  /api/anivey/search route remains available for compatibility.
- Deploy the API first. Set ANIVEY_API_URL to the reachable API origin on the
  Next server during build and runtime. Development defaults to loopback port
  4000. An unconfigured production deployment uses the legacy provider.
  ANIVEY_CATALOG=off rolls back all reads. ANIVEY_SEARCH=off rolls back search.
- Browse preserves ranking semantics using AniList metadata and a batch of DB
  mappings. Local SQL ranking by score or year is an approximation during an
  outage. Degraded pages bypass HTTP caching. Local search uses indexed titles
  with external search on a miss. Titles without a valid AniList mapping cannot
  be linked using the existing watch URL scheme. Avoid guessing an ID.
- Schedule uses UTC and up to 50 entries per day. AniList supplies airing times
  with known local next airings as a backup. Temporary API failure can use the
  pre-existing provider client. A 404 or 409 from title lookup is terminal.
- Preserve AniList IDs in watch links, favorites and progress. aniveyId is
  optional metadata. teams describes the title, not a particular episode.
- The standalone API owns catalog imports, mappings, teams and episode availability.
  The embedded catalog prototype lives in src/server/catalog-v1 outside app routing. Its CLI remains available for offline work.
- Playback today uses the existing watch resolver. Next, resolve the AniList ID
  through resolveAniListId before requesting episode options. Never substitute one
  ID namespace for another. Treat 404 as unmapped, 409 as ambiguous and 5xx as
  temporary. Preserve the selected language and team across episodes when available.
  Ask before changing teams. Keep session URLs out of shared caches and logs.
- Keep watch history keyed by its existing IDs until a migration has been tested.
  Keep EN default, UK and DE translations, current CSS tokens and storage keys.

## Release gates
Test search with the API enabled, disabled and unavailable. Verify title identity,
content filtering, episode selection, playback start, seeking and resume on desktop
and mobile. Measure startup failures and time to first frame by provider before
switching playback defaults. Keep the existing resolver available for rollback.
