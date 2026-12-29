# Profile and episode alerts

Run npx prisma migrate deploy and npx prisma generate with the application stopped. Use the same DATABASE_URL and AUTH_SECRET across instances.

GET /api/library returns the current user's statuses. Add ?cards to resolve metadata in batches. The watch page and library use PUT and DELETE /api/list/[id]. Activity, including the seven-day chart, reflects browser history. The completion ratio counts completed entries divided by all listed titles.

GET /api/notifications returns the private inbox, preferences and subscriptions. Pass before=<last notice ID> for older pages. PATCH accepts {read: id}, {read: "all"}, {enabled: boolean} or {animeId: number, subscribe: boolean}. Enabling alerts again starts a fresh interval.

While signed in, Way polls every five minutes in the foreground and checks up to seven UTC calendar days on return. Unique user, anime and episode keys prevent duplicates. No email, push or background worker. Broadcast times come from the catalog schedule with AniList fallback (first 50 entries per fallback day). Schedule changes or incomplete feeds may miss releases. Playback or dub availability needs a verified episode publication feed. Connect it to the same deduplicated write path before labeling episodes playable.