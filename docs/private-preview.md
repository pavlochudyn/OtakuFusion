# Private Aniway preview

Start the local account database with `npm run db:local -- start`. Apply pending Prisma migrations with `npx prisma migrate deploy` against the local account database. In AniVey-API run `npm start` with ANIVEY_SYNC=off for a static local catalog. Keep the API on loopback port 4000. Build Aniway with `npm run build` and use `npm run start -- -p 3001`. Open http://localhost:3001.

Run `npm run ops:check` to check configuration and readiness. GET /api/health checks the account table and the catalog API. GET /health/ready on the API requires at least one title. Capture stderr for request_error, route_error, readiness_failed and catalog_error. No external alert service is configured.

## Local recovery checks

`npm run db:backup` saves an encrypted application snapshot. The database start command runs it when due. Keep `npm run db:backup:watch` running for hourly checks with a 24-hour interval between copies. Run `npm run db:verify` to replay the latest snapshot inside a rolled-back schema and compare every table. This tool is for the small local database only. It holds data in memory and excludes database roles and server configuration. No automatic pruning or overwrite of live records. Store .way-local/accounts.key separately from .way-local/backups when exporting. Loss of the key makes recovery impossible. Keep matching migrations.

In AniVey-API use `npm run backup:verify -- <archive>` for an existing catalog archive. Do not start a second writer on the active PGlite directory.

## Before external access

- Run `npm run ops:check -- --production` with both database URLs in a private operator environment. Use separate PostgreSQL databases with verified TLS, tested off-host backups, retention and recovery drills. Only the API needs CATALOG_DATABASE_URL at runtime.
- Configure HTTPS and trusted host filtering at the reverse proxy. Restrict direct API access. Register /api/auth/callback/google and /api/auth/callback/anilist on the final AUTH_URL and test both sign-in flows. The check only verifies configuration.
- The media proxy /api/m3u8-proxy is closed unless AUTH_URL points to localhost. Keep it closed on a public address, because it fetches any public URL.
- Give one account the MODERATOR role with `npm run user:role -- <username> MODERATOR`. Reported comments appear at /moderation.
- Review data retention, deletion, analytics, processor disclosures and contact details. Document permissions for each media source, territory and use before opening access.
- Verify each authorized video source from the target host, including playlists, audio switching, subtitles and seeking. Configure external alerts and test downtime notification.
