<div align="center">

# Aniway

**An anime catalog and tracker** with a custom player, accounts and a multi-language interface.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![CI](https://github.com/pavlochudyn/OtakuFusion/actions/workflows/ci.yml/badge.svg)](https://github.com/pavlochudyn/OtakuFusion/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-otaku--fusion.vercel.app-9146FF?style=flat-square)](https://otaku-fusion.vercel.app/)

[Live demo](https://otaku-fusion.vercel.app/) · [Features](#features) · [Architecture](#architecture) · [Quick start](#quick-start)

</div>

![Aniway — home page with spotlight hero and trending carousel](./docs/readme-banner.jpg)

---

## Overview

Aniway is a personal portfolio project built with Next.js 16 and React 19. It covers the parts of a real product that are easy to skip in a demo: accounts, data sync, backups, outage handling, image delivery and tests.

The interface is available in English, Ukrainian and German. Anime titles and descriptions stay in the language of the source data.

The project is not monetized and claims no rights to any anime, video, subtitles or artwork. See [LICENSE](LICENSE).

## Features

**Catalog**
- Home page with a spotlight, new releases and a random pick
- Search, genres, filters, rankings and a release calendar
- Title pages with seasons, cast, trailer, statistics and translation teams

**Account**
- Sign-in with a password, Google or AniList
- Lists, favorites, watch history and progress, synced to the account
- Import from AniList, new episode notifications, achievements and discussions
- Five themes and three interface languages

**Player**
- Artplayer with HLS.js: quality, speed, subtitles and skip intro or outro
- Optional Anime4K upscaling on the GPU
- Resume from the last position

## Tech stack

| Area | Technologies |
|------|--------------|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | SCSS design tokens, Tailwind CSS 4 |
| Data | TanStack Query, Zod, AniList GraphQL |
| Accounts | Auth.js, Prisma, PostgreSQL |
| Languages | i18next |
| Tests | Vitest, Playwright |

## Architecture

```mermaid
flowchart LR
  Browser --> Next["Next.js app and route handlers"]
  Next --> DB[("PostgreSQL: accounts, lists, progress")]
  Next --> API["AniVey API: catalog, optional"]
  Next --> AniList["AniList: metadata"]
  API --> AniList
```

- The catalog comes from a separate AniVey API. The app falls back to AniList when that API is unavailable.
- Sign-in attempts are limited per account in PostgreSQL, so the limit holds across server instances.
- Catalog art is resized and cached by Next.js.
- Only the English texts ship with the app. Other languages load on demand.

More detail: [architecture](docs/architecture-v2.md), [accounts](docs/way-auth.md), [quality checks](docs/quality.md), [private preview](docs/private-preview.md).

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

Open [http://localhost:3001](http://localhost:3001). Google and AniList sign-in, avatar upload and email verification are optional. [`.env.example`](.env.example) lists their variables.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server on port 3001 |
| `npm run build` / `npm run start` | Production build and server |
| `npm run predeploy` | Lint, types, unit tests and build |
| `npm run test:e2e` | Browser tests against a running server on port 3001 |
| `npm run ops:check` | Configuration and readiness check |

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

## Status and limitations

- **Video is not ready for a public release.** Playback uses third-party sources, and permission to use them has not been documented. The catalog and accounts do not depend on them.
- Password recovery by email is not available. Google and AniList sign-in work without a password when configured.
- There is no native app or offline mode.
- The live demo may run an older version than this branch.

---

## Author

**Pavlo Chudyn** — Software Engineer

[![GitHub](https://img.shields.io/badge/GitHub-pavlochudyn-181717?style=flat-square&logo=github)](https://github.com/pavlochudyn)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-pavlo--chudyn-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/pavlo-chudyn-978547246)

---

<div align="center">

If Aniway is useful to you, consider giving the repo a **star**.

</div>
