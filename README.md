<div align="center">

<img src="./public/brand/way-mark.svg" width="72" alt="" />

# Aniway

**Find anime, track what you watch and see what airs next.**<br />
A full-stack portfolio project in Next.js 16 and React 19, with its own catalog API.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.prisma.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

[Architecture](#architecture) · [Problems I solved](#problems-i-solved) · [Features](#features) · [Quick start](#quick-start)

</div>

![Aniway home page with a spotlight title and new releases](./docs/screen-home.jpg)

| Catalog with filters | Release calendar |
|---|---|
| ![Catalog filtered by two genres and age rating](./docs/screen-catalog.jpg) | ![Release calendar with episodes for one day](./docs/screen-calendar.jpg) |

## Architecture

![Aniway architecture: the browser talks to one Next.js app, which reads accounts from PostgreSQL and the catalog from the AniVey API, with AniList as a fallback](./docs/architecture.svg)

- **One app, one API.** Next.js renders the pages and prepares data for the interface. The catalog lives in a separate NestJS service, AniVey API, kept in a private repository.
- **Personal data stays apart.** Accounts, lists and progress are in PostgreSQL. The catalog can fail or be rebuilt without touching them.
- **Every source can fail.** A popular catalog page comes from the shared cache, then from the AniVey API, then from AniList directly.

The diagram leaves out video sources. See [Status and limitations](#status-and-limitations).

## Problems I solved

**A calendar that broke when you clicked quickly.** AniList allows about 30 requests a minute. Counting outgoing requests showed the cause: every visible link loaded its title page in advance. Links now preload only when the visitor points at them, and the API reads a week at once. In a local test, 45 quick day changes went from repeated errors to none, with 3 requests to AniList.

**An outage that could empty the cache.** When a source is down, a page may get only part of its data. That part is shown to the visitor but never saved over a complete copy.

**Sign-in limits across several servers.** A counter in memory resets on each server. The limit is one atomic PostgreSQL query, and the key is hashed so that e-mail addresses are not stored.

**Pages that jumped while loading.** Profile placeholders reuse the layout of the real blocks. A browser test checks that a library card appears in exactly the same place and size as its placeholder.

**Sharper video without freezing the page.** The player can upscale the picture with WebGPU. If the graphics card is too slow, it lowers the level, then returns to the original video.

## Features

**Catalog**
- Search and filters by genre, format, status, year, age rating and Ukrainian content
- Rankings, a release calendar and translation teams
- Title pages with seasons, cast, trailer and discussions

**Account**
- Sign-in with a password, Google or AniList
- Lists, favorites and progress saved to the account
- AniList sync, new episode notifications and achievements

**Interface**
- English, Ukrainian and German
- Several color themes, keyboard access and support for reduced motion
- Layouts for phones and desktop

**Player**
- Quality, speed, subtitles, and skipping of intros and endings
- Choice of audio track, with an option to hide Russian audio
- Resume from the last position
- Optional upscaling and a cinema picture mode

![Personal library with lists, statuses and filters](./docs/screen-library.jpg)

## Tech stack

| Area | Technologies |
|------|--------------|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | SCSS design tokens, Tailwind CSS 4 |
| Data | TanStack Query, Zod, AniList GraphQL |
| Accounts | Auth.js, Prisma, PostgreSQL |
| Catalog API | NestJS 12, PGlite or PostgreSQL |
| Player | Artplayer, HLS.js, WebGPU with [Anime4K](https://github.com/Anime4KWebBoost/Anime4K-WebGPU) |
| Tests | Vitest, Playwright |

## Quick start

You need Node.js 22 and an empty PostgreSQL database.

```bash
git clone https://github.com/pavlochudyn/OtakuFusion.git
cd OtakuFusion
npm install
cp .env.example .env.local
```

Set these values in `.env.local`:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Random string, for example from `openssl rand -base64 32` |
| `AUTH_URL` | `http://localhost:3001` |
| `ANIVEY_CATALOG` | `off` if you do not run the AniVey API |

Create the tables and start the app:

```bash
node --env-file=.env.local node_modules/prisma/build/index.js migrate deploy
npm run dev
```

Open [http://localhost:3001](http://localhost:3001). Without the AniVey API the catalog comes from AniList, and Ukrainian filters are unavailable. Google and AniList sign-in, avatar upload and e-mail are optional. [`.env.example`](.env.example) lists their variables.

## Tests

| Command | What it checks |
|---------|----------------|
| `npm run predeploy` | Lint, types, unit tests and a production build |
| `npm run test:e2e` | Sign-in, player, catalog and library in Chrome |
| `npm run ops:check` | Configuration and readiness |

Browser tests need the app on port 3001, the AniVey API, a local database and ffmpeg. The player test uses a clip generated on the spot. More in [quality checks](docs/quality.md) (in Ukrainian).

## Project structure

```
src/
├── app/         Pages and route handlers
├── features/    Watch, player, profile, auth, discover, community, catalog, theme
├── server/      Server-only code: catalog, auth, limits
├── components/  Shared interface
├── i18n/        Dictionaries
└── style/       Design tokens and global styles
prisma/          Schema and migrations
e2e/             Browser tests
```

Design notes: [architecture decisions](docs/architecture-v2.md). Next steps: [planned features](FEATURES.md).

## Status and limitations

- **Video is not ready for a public release.** Playback uses third-party sources, and permission to use them has not been documented. The catalog and accounts do not depend on them.
- **There is no public demo yet.** The screenshots show the current version running locally.
- Password recovery needs a configured mail server.
- There is no native app or offline mode.

The project is not monetized and claims no rights to any anime, video, subtitles or artwork. See [LICENSE](LICENSE).

## Author

**Pavlo Chudyn**, software engineer

[GitHub](https://github.com/pavlochudyn) · [LinkedIn](https://www.linkedin.com/in/pavlo-chudyn-978547246)
