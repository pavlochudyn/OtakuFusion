# Planned features

Ideas for Aniway that are not built yet. The order is the order I plan to work in. What already works is in the [README](README.md#features).

| # | Feature | Status |
|---|---------|--------|
| 1 | [Public demo](#1-public-demo) | Next |
| 2 | [Hosted PostgreSQL](#2-hosted-postgresql) | Next, choosing a provider |
| 3 | [Watch together](#3-watch-together) | Planned |
| 4 | [World map of visits](#4-world-map-of-visits) | Planned |
| 5 | [Russian dubbing teams](#5-russian-dubbing-teams) | Player ready, waiting for permission |

## 1. Public demo

A version anyone can open from a link, without signing up.

- [ ] Demo mode with openly licensed video, such as Blender films, instead of third-party sources
- [ ] Demo account with a filled library, statistics and achievements
- [ ] Demo data resets on a schedule, and visitors cannot change the password or delete the account
- [ ] Catalog API hosted, or the AniList fallback used on purpose
- [ ] Publishing from `main` turned on again in `vercel.json`

**Done when** a new visitor can browse, open the profile and play a video within a minute.

## 2. Hosted PostgreSQL

Accounts already use PostgreSQL through Prisma, but only on a local machine.

- [ ] Choose a provider: region in the EU, automatic backups, connection pooling
- [ ] Apply the migrations to an empty database
- [ ] Set `DATABASE_URL` and run the [release checks](docs/release.md)
- [ ] Restore a backup once, to know that it works

**Done when** `/api/health` reports the accounts database as ready on the hosted site.

## 3. Watch together

Friends open one link and watch the same episode in step.

- [ ] Room with an invite link, a host and a list of viewers
- [ ] Shared play, pause, seek and episode change
- [ ] Small corrections when someone falls behind, without visible jumps
- [ ] Room chat with the same reporting as comments
- [ ] Rooms close by themselves when everyone leaves

The server shares only the position and commands, never the video. Live updates need a long-lived connection, so this probably means a small separate service.

**Done when** two browsers stay within half a second of each other after pausing, seeking and a lost connection.

## 4. World map of visits

An infographic that shows which countries visitors come from.

- [ ] World map with countries shaded by number of visits, plus a table with the same numbers
- [ ] Periods: 7 days, 30 days, all time
- [ ] Only daily totals per country are stored: no IP addresses, no cities, no visitor profiles
- [ ] Countries with very few visits are grouped as "Other"
- [ ] Privacy policy updated before counting starts

**Done when** the map works with a keyboard and on a phone, and the database holds nothing that points to one person.

## 5. Russian dubbing teams

The player can already offer a Russian track when a video contains one, and viewers can hide it in settings. No source with Russian audio is connected.

- [ ] Ask AniDub and AniLibria for permission to show their work, and keep the answer in writing
- [ ] Check that the video itself may be shown too: a dubbing team cannot give rights to the anime
- [ ] Name the team next to the track

**Done when** there is written permission for both the audio and the video. Until then this stays off.
