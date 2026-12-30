# Way — автентифікація та списки

Потрібні Node.js 22.14+, PostgreSQL і змінні з .env.example. Для застосунку й CLI Prisma задайте їх у середовищі або в локальному .env, який не потрапляє в Git.

```dotenv
DATABASE_URL=postgresql://way:password@localhost:5432/way
AUTH_SECRET=
AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
ANILIST_CLIENT_ID=
ANILIST_CLIENT_SECRET=
TRUST_PROXY_IP=0
```

Згенеруйте випадковий AUTH_SECRET командою `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Для production використовуйте секрет зі сховища, HTTPS, точний зовнішній AUTH_URL без шляху, TLS до віддаленої БД і окремого користувача для міграцій. Ніколи не публікуйте секрети через NEXT_PUBLIC_*.

```sh
npm ci
npx prisma generate
npx prisma migrate dev
npm run dev
```

Міграція вже збережена у prisma/migrations. Для розгортання виконайте `npx prisma migrate deploy`, `npx prisma generate`, `npm run build`, `npm start`. Не запускайте migrate dev на робочій БД. Локальний оригінал URL має збігатися з адресою у браузері.

Зареєструйте у консолях провайдерів ці URL, замінивши домен на свій.

- Google — https://example.com/api/auth/callback/google
- AniList — https://example.com/api/auth/callback/anilist

Для Google локально можна використовувати http://localhost:3000/api/auth/callback/google. AniList отримує лише Viewer, не надає email. Увійдіть у свій профіль Way і прив’яжіть AniList у /profile/manage, щоб не створити окремий профіль. Список Way не синхронізується з AniList.

Auth.js використовує JWT для сумісності з Credentials. Роль і версія сесії звіряються з БД. Зміна пароля відкликає попередні сесії. Ролі призначає адміністратор у БД. MODERATOR та ADMIN можуть видаляти чужі коментарі. Публічні сторінки /profile/[username] показують списки, біографію, аватар і роль. Історія перегляду й обране залишаються приватними.

На вході обмежте довірені Host і X-Forwarded-Host, розмір запитів та частоту звернень. Спроби входу рахуються в PostgreSQL (таблиця RateLimit), до 10 на хвилину для пари акаунт та IP, тож ліміт спільний для всіх процесів. Реєстрація додатково обмежена за IP. Решта лімітів працює у пам’яті процесу. Без довіреної адреси відвідувачі ділять удесятеро ширший ліміт. TRUST_PROXY_IP=1 вмикайте лише за проксі, що перезаписує X-Real-IP і блокує прямий доступ. На Vercel адреса визначається автоматично. Для OAuth вкажіть ключі обох провайдерів. Для перевірки пошти й відновлення пароля задайте EMAIL_VERIFICATION=on і додайте SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS. Для завантаження аватарів — CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. Для каталогу — ANIVEY_API_URL. Для наявних коментарів — MONGODB_URI.

## Перенесення з MongoDB

Створіть резервні копії. Зупиніть записи старої версії. Задайте MONGODB_URI з правами читання та DATABASE_URL нової БД. Цільова таблиця User має бути порожньою. Після міграції схеми перевірте дані, потім виконайте імпорт один раз перед відкриттям реєстрації.

```sh
node --env-file=.env scripts/import-way-users.mjs
node --env-file=.env scripts/import-way-users.mjs --apply
```

Скрипт зберігає ідентифікатори авторів, хеші bcrypt, підтвердження пошти, обране й історію. Старі сесії не переносяться. Паролі з меншою вартістю хешування оновлюються після успішного входу. Старі імена нормалізуються, для конфліктних або недопустимих імен генерується way_ з ідентифікатором. Перевірте результати на копії перед запуском. Дані MongoDB не видаляються.
