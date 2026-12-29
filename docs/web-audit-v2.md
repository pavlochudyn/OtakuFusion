# AniVey Web audit on develop/v2

Scope covers the Next.js working tree including pending work. The separate API,
hosting policies, production accounts and database were outside this review.

## Decisions and regression checks

- The only in-tree caller of the embedded catalog was the prototype developer
  page. Both moved to src/server/catalog-v1. The standalone Developers app
  is unchanged. Check external consumers before deploying this route removal.
  Keep pg in devDependencies for the legacy CLI. Never run two writers on one
  PGlite directory.
- Search validates query cardinality, lengths, numeric IDs, catalog size and
  AniList data before genre filtering. Malformed results use a non-cacheable
  fallback. Existing success TTL is private, 60 seconds. Catalog fetches and
  GraphQL lookups bypass Next data caching. Home uses separate hourly revalidation.
- Media transport checks each redirect, limits forwarded metadata, disallows
  nondefault ports and IPv6 literals and hides exception text. Browser playback
  needs regression checks for provider-specific headers, range seeking and CDN
  redirects. The remote relay is a separate deployment.
- Client state changes cover poster replacement, forms, theme, episode selection,
  title changes and language selection. Test profile edits and returning to a
  saved episode in a browser before release.
- npm audit initially reported 27 affected packages including five critical.
  After compatible updates, Nodemailer 11 and Tailwind 4 updates, full and
  production audits reported zero. Recheck on each lockfile change.
  Mail is tested using local JSON transport only.

## Release follow-up

1. Restrict outbound media traffic to verified providers at the network layer.
   Hostname validation alone cannot guarantee the resolved address. Add request
   quotas and response-size limits before opening public proxy traffic.
2. Run playback smoke tests on desktop and mobile, including EN, JA and UK.
   Verify SMTP in staging and check Tailwind rendering after the update.
3. Review authentication, access control, account deletion, secrets and the
   standalone API separately. No end-to-end security certification is implied.
4. Repeat npm run lint, npm run type-check, npm test, npm run build,
   npm audit and npm audit --omit=dev. Inspect the built app paths manifest
   for /api/anivey/search and absence of legacy /api/v1 and /developers.
