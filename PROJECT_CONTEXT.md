# Aniway · Контекст проєкту

Aniway — вебзастосунок для пошуку аніме, перегляду серій і ведення особистої бібліотеки. Назва репозиторію — OtakuFusion. У коді ще трапляються попередні назви OtakuFusion та AniVey, зокрема в адресах API, CSS і ключах браузерного сховища.

Документ описує гілку `develop/v2` станом на 30 грудня 2026 року. Гілку ще не відправляли на GitHub, а розгорнуту версію тут не перевіряли.

## Як працюємо

- З Павлом спілкуємося українською. Основна мова інтерфейсу — англійська. Є локалізації EN, UK та DE у `src/i18n/locales`.
- Павло сам визначає наступне завдання. У цьому файлі немає черги робіт. Старі аудити й скриншоти слугують довідкою.
- Перед редагуванням звірити `git status`, локальні зміни, `AGENTS.md` та відповідний розділ `node_modules/next/dist/docs/`. Зберігати наявні зміни користувача.
- Для змін UI перевіряти результат у браузері, включно з переходами між сторінками. У звіті розділяти фактично перевірене й припущення.
- Особливо обережно працювати з авторизацією та даними. Для звичайних UI-правок не потрібні міграції, очищення БД чи заміна локальних секретів.

## Локальне середовище

Репозиторій на поточному ПК — `C:\code\OtakuFusion`. Використовуються npm, Node.js 22.14+ за документацією проєкту, Next.js 16 App Router, React 19, TypeScript, SCSS, TanStack Query 5, Motion, Auth.js v5 beta, Prisma 6 і PostgreSQL.

| Команда | Призначення |
| --- | --- |
| `npm run dev` | Next.js з Turbopack, системними CA й портом 3001 |
| `npm run dev:webpack` | Резервний запуск з Webpack |
| `npm run type-check` | TypeScript без генерації файлів |
| `npm run lint` | ESLint |
| `npm test` | Разовий запуск Vitest |
| `npm run build` | Production-збірка |
| `npm start` | Запуск готової збірки |
| `npm run analyze` | Аналіз окремої Webpack-збірки |
| `npm run test:e2e` | Браузерні тести Playwright, потрібні Chrome, БД та AniVey-API |
| `npm run db:local` | Локальний PostgreSQL |
| `npm run db:backup`, `npm run db:verify` | Резервна копія БД та її перевірка. Копію робити перед кожною міграцією |
| `npm run user:role -- <ім'я> MODERATOR` | Призначити модератора |
| `npm run ops:check` | Перевірка налаштувань перед випуском |

Локальна адреса — [localhost:3001](http://localhost:3001/). У Windows PowerShell можна використовувати `npm.cmd`. У старому прикладі в `docs/way-auth.md` фігурує порт 3000. Для OAuth звіряти фактичний origin, `AUTH_URL` і зареєстровані callback URL. `localhost` та `127.0.0.1` — різні хости.

Зразок конфігурації — `.env.example`. У локальній копії є `.env` і `.env.local`. Значення секретів у документі відсутні.

- БД і сесія — `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`.
- Провайдери — `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ANILIST_CLIENT_ID`, `ANILIST_CLIENT_SECRET`.
- Інші параметри залежать від функції. У зразку є `NEXT_PUBLIC_SITE_URL`, `TRUST_PROXY_IP`, `SMTP_*`. Застосунок використовує PostgreSQL. MONGODB_URI потрібна лише для імпорту старих даних.

## Карта застосунку

| Частина | Де шукати |
| --- | --- |
| Спільна оболонка, навігація, футер | `src/app/layout.tsx`, `src/components/CoreLayout/` |
| Головна, каталог, добірки, пошук | `src/app/(home)/`, `src/app/anime/`, `src/app/discover/[section]/`, `src/app/search/` |
| Картки та швидкий пошук | `src/features/catalog/ui/Card/`, `src/components/CoreLayout/Navbar/QuickSearch/` |
| Сторінка тайтлу та окремий перегляд | `/watch/[id]`, `/watch/[id]/play`, `src/features/watch/ui/watch-play/` |
| Відео й елементи керування | `src/features/player/`, `src/features/watch/` |
| Профіль, редагування, налаштування | `/profile/[username]`, `/profile/manage`, `/profile/preferences`, `src/features/profile/` |
| Бібліотека, сповіщення, обговорення | `/library`, `/notifications`, `src/features/community/`, `src/app/api/` |
| Скарги на коментарі, лише для модераторів | `/moderation`, `src/features/community/ReportQueue.tsx` |
| Відновлення пароля | `src/features/auth/`, `src/server/auth/password-reset.ts` |
| Команди, інформація, приватність | `/teams`, `/about`, `/privacy-policy` |
| Стилі й анімації | `src/style/main.scss`, `src/features/theme/`, `src/components/ui/ContentReveal.tsx`, `src/components/ui/reveal.scss` |

## Де лежать файли

- `src/app` містить маршрути. Компоненти однієї сторінки лежать поруч у `_components`.
- `src/features/<тема>` ділиться на `ui` (компоненти), `hooks`, `lib` (логіка без розмітки) і, за потреби, `styles`. У корені теми лишається тільки `index.ts`. Маленькі теми, як-от `community`, папок не потребують.
- Компонент, що розрісся, стає папкою: головний файл збирає сторінку, частини лежать поруч, запити й стан виносяться в хуки. Приклади: `watch/ui/title-page`, `watch/ui/watch-list`, `profile/ui/shelf`, `profile/ui/alerts`, `discover/ui/schedule`.
- Орієнтир для компонента — до 200 рядків. Ділити варто за змістом, а не заради числа.

## Як рухаються дані

**Каталог.** Основні точки входу — `src/lib/api/web-catalog.ts`, `src/lib/api/anime-search.ts`, `src/lib/anilist/`. Є маршрути `/api/anivey/catalog/[resource]`, `/api/anilist/graphql` та `/api/anilist/distribution/[id]`. Рейтинг і розподіл статусів AniList описують аудиторію AniList. Це не лічильник фактичних запусків відео у Way.

**Перегляд.** Нумерація серій орієнтується на каталог. Українські команди пов’язані з Hikka, японське та англійське аудіо — з Anikoto. Маршрути включають `/api/watch/resolve`, `/api/anikoto/match`, `/api/m3u8-proxy` та `/api/tvdb/spotlight-art`. Наявність озвучки в переліку не гарантує відтворення конкретної серії. Вибір серії та озвучки зосереджений у PlaybackBar. Artplayer і HLS.js відповідають за відео. Субтитри мають окреме меню.

**Акаунти.** `src/auth.ts` містить Auth.js із JWT-сесіями на 7 днів, Google, AniList та входом за обліковими даними. Поряд з `/api/auth/[...nextauth]` є окремі обробники входу, реєстрації й даних користувача. Схема — `prisma/schema.prisma`. Моделі включають User, Account, Session, VerificationToken, UserAnimeStatus, AnimeSubscription, EpisodeNotice, EpisodeProgress, Discussion, DiscussionReport та RateLimit. Зміна пароля збільшує `sessionVersion`, тому сесії на інших пристроях завершуються.

**Стан входу.** `AuthContext` питає `/api/auth/me`. Відповідь без користувача означає гостя, а помилка запиту нічого не каже про сесію, тому запит повторюється (`src/context/auth/loadSession.ts`). Історія перегляду завантажується після користувача. Її готовність показує `historyReady`, на неї чекає сторінка перегляду.

**Бібліотека.** `/api/library` і `/api/list/[id]` обслуговують статуси WATCHING, COMPLETED, PLANNED, ON_HOLD, DROPPED. Закладки мають окремий `/api/favorites`. Він змінює список однією SQL-командою, щоб одночасні запити не губили закладок. Картки беруться з каталогу, а відсутні там з AniList по 50 за запит (`src/lib/anilist/getMediaCards.ts`). Для AniList уже існує `/api/anilist/sync` з попереднім переглядом, імпортом, експортом і перевіркою конфліктів. Це окрема операція від входу через AniList.

**Прогрес і сповіщення.** У коді є браузерна історія, серверний `/api/progress` та модель EpisodeProgress. Наскрізну синхронізацію між пристроями під час останньої перевірки не тестували. `/api/notifications` обслуговує підписки та прочитані сповіщення. За документацією, нагадування спираються на розклад виходу серій і не підтверджують доступність озвучки.

## Візуальні домовленості й останні зміни

- Темна палітра Way, фіолетові акценти, м’які переходи фону, компактні панелі, узгоджені іконки й видимий клавіатурний фокус. AniHub та Netflix використовувалися як орієнтири.
- Навігація починається одразу. Контент плавно з’являється в міру готовності. Уникаємо штучних пауз, масових скелетонів і спінерів. Поважаємо `prefers-reduced-motion`.
- У UnifiedWatch прибрали очікування обкладинки до 950 мс. WatchPlayShell показує доступний фон і підвантажує плеєр на запит або для автозапуску.
- Картки використовують завантажений постер для підсвітки. Prefetch вмикається при наведенні, фокусі або торканні. Стан закладки вибирається окремо для конкретного тайтлу.
- Швидкий пошук відкривається через `/`, `Ctrl+K` або `Cmd+K`. Є історія, фільтри, стрілки, Enter, Esc та повтор запиту. Затримка введення — 180 мс. Пошукові запити підтримують скасування.
- Логотип у шапці завантажується одразу, у футері — відкладено. Доступний підпис кнопки Play/Pause оновлюється за подіями відео.

## Тести

- `npm test` запускає швидкі тести. Тести з базою пропускаються, доки не задано `WAY_LOCAL_INTEGRATION=1` і `DATABASE_URL` локальної БД на 127.0.0.1.
- Для тестів маршрутів є `src/server/testing/sandbox.ts`: транзакція завжди скасовується, тож дані не змінюються. Одночасні запити так не перевірити, приклад для них — `src/app/api/favorites/route.integration.test.ts`.
- Реєстрацію, зміну пароля й профілю, списки та сповіщення перевіряє `src/app/api/account-routes.integration.test.ts`.
- Нові тексти додавати одразу в EN, UK та DE. Це перевіряє `dictionaries.test.ts`.

## Що не перевірено

- Надсилання листів через справжній SMTP і завантаження аватарів у Cloudinary.
- Вхід через Google та AniList зі справжніми ключами.
- Відтворення із зовнішніх джерел відео. Тест плеєра працює з локально створеним кліпом.
- Вигляд посилань у Telegram та Discord.

[Порядок дій на день релізу](docs/release.md)

Додаткові матеріали — `docs/architecture-v2.md`, `docs/way-auth.md`, `docs/profile-alerts.md`, `docs/web-audit-v2.md`. Частина README описує попередню версію продукту. Для поточної поведінки пріоритет мають реалізація й перевірка в браузері.

[Аудит навігації, кешування та пріоритети](docs/navigation-performance.md)

## Синхронізація та спільнота

Міграція PostgreSQL, повтори прогресу, кеш профілю й перевірки описані в [docs/sync-community.md](docs/sync-community.md).

[Модулі, UI, браузерні тести й заміри Core Web Vitals](docs/quality.md)
