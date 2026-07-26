# AGENTS.md

Руководство для агентов, работающих с репозиторием `furniture-cleaning-service`.
Все объяснения, планы, комментарии и отчёты — на русском. Английский — только в коде, командах, названиях библиотек и API.

## Проект

FreshWave — одностраничный сайт (SPA в рамках App Router) для заказа выездной химчистки мебели в КМВ. Мобильно-ориентированный. Корзина услуг, галерея работ, форма заявки, отправка в Telegram. Прод: `furniture-cleaning-service.vercel.app`. Личный проект, развивается итеративно (рефакторинг, обновление зависимостей, новый функционал).

## Стек

- **Next.js 16** (App Router, `output: "standalone"`, Turbopack по умолчанию для `dev` и `build`), **React 19.2**, **TypeScript 6** (`strict: true`, `target: ES2022`, `moduleResolution: bundler`). TS 7 не используем — Next.js 16.2.12 и `typescript-eslint` (в `eslint-config-next/typescript`) пока не поддерживают TS 7.
- Менеджер пакетов — **npm** (есть `package-lock.json`). Другие не использовать.
- Стили: **SCSS** (`sass`) + **Tailwindcss 3.4**. В `globals.scss` подключение через `@use "tailwindcss/{base,components,utilities}"` (SCSS-синтаксис), а не `@tailwind`-директивы — нужна связка `postcss-scss` (уже в devDeps). Tailwind-плагины и кастомные цвета (`background`, `foreground` через CSS-переменные) заданы в `tailwind.config.ts`. **Не обновляй `tailwindcss` через `@latest` без проверки** — v4 переехала на отдельный пакет `@tailwindcss/postcss` и ломает `postcss.config.mjs`; миграция на v4 — отдельная задача.
- Состояние корзины: **zustand** с `persist` в `localStorage` (ключ `cart-storage`).
- Форма: **react-hook-form** + **zod 4** (`@hookform/resolvers` 5), телефон через **react-phone-number-input**, модалка — **react-modal** (вызывается `Modal.setAppElement("#root")` — `id="root"` висит на `<body>` в `layout.tsx`, не удалять). В zod 4 `z.literal(true, { message: ... })` вместо старого `errorMap`; `z.record` требует key+value schemas.
- Слайдер галереи: **swiper 14**.
- Sitemap/robots: нативные `src/app/sitemap.ts` и `src/app/robots.ts` (App Router metadata routes). Без `next-sitemap` и `postbuild`.

## Команды

- `npm run dev` — дев-сервер на `localhost:3000`.
- `npm run build` — прод-сборка (Turbopack по умолчанию).
- `npm start` — запуск прод-сборки.
- `npm run lint` — `eslint .` (Flat Config, `eslint.config.mjs`). В Next 16 `next lint` удалён — используем ESLint CLI напрямую.
- Отдельной команды typecheck **нет**. Перед коммитом проверяй типы вручную: `npx tsc --noEmit`.
- Тестов и CI в репозитории нет.

## Архитектура

```
src/
  app/                  # App Router: layout.tsx, page.tsx, not-found.tsx, api/
    api/send-form/route.ts     # POST: сборка сообщения и отправка в Telegram Bot API
  components/           # по одному компоненту на папку/файл, default-экспорт
  config/               # metadata, viewport, font, schema — дефолт-экспорт констант
  data/                 # services, contacts, faq, advantages, gallery — данные сайта
  store/CartStore.ts    # единственный zustand-стор
  styles/               # глобальные и покомпонентные .scss (импортируются в компонентах)
  types/                # по одному типу на файл, default-экспорт
  utils/                # чистые функции: форматирование, валидация, отправка
public/                 # статика (cards/, icons/socials/, gallery/), сгенерированные sitemap/robots не коммитятся
```

Весь UI — русскоязычный. Идентификаторы, команды, API — на английском.

### Галерея работ

Изображения примеров работ лежат в `public/gallery/` (формат `.webp`), список с alt-текстами — в `src/data/gallery.ts` (`{ src, alt }[]`, default-экспорт). `ExamplesGallery` читает этот массив синхронно. Добавление новых работ: положить `.webp` в `public/gallery/` и дописать запись в `src/data/gallery.ts`. Оптимизация вариантов (AVIF/WebP под устройство) — через `next/image`.

### Конвенции кода (вытекают из текущей кодовой базы)

- Импорты через алиас `@/*` → `./src/*`. Сначала внешние, потом `@/...`, потом относительные.
- Каждый компонент — `default export`, имя в PascalCase. Типы в `src/types/` — тоже `default export`, по одному типу на файл (`import Service from "@/types/Service"`).
- `"use client"` ставится только там, где реально нужны хуки/события (`useState`, `useEffect`, `onClick` и т.п.). Серверные компоненты — `layout.tsx`, `page.tsx`-обёртки, `not-found.tsx`, API-роуты.
- Стили компонента — отдельный `src/styles/<Name>.scss`, импортируется строкой `import "@/styles/Name.scss"`. CSS-классы через kebab-case, без CSS-модулей.
- Атомарные утилиты (`src/utils/*`) — default-экспорт, чистые функции, без сайд-эффектов (исключение — `sendToTelegram.ts`, там `fetch`/`alert`).
- Данные сайта — в `src/data/*`, default-экспорт массива/объекта. Контактные данные берутся из `process.env` в `src/data/contacts.ts` (с fallback на пустую строку).
- API-роуты пишут ошибки в `console.error` по-русски, возвращают `NextResponse.json({ error }, { status })`. Не логировать секреты (`TELEGRAM_BOT_TOKEN`).

### `/api/send-form` — защита от злоупотреблений

API непублично доступен, и его нельзя открывать без защиты:

- **Проверка Origin/Referer** против `NEXT_PUBLIC_SITE_URL` (в `NODE_ENV=development` разрешён `localhost`). Чужой Origin → `403`.
- **zod-схема** `BodySchema` на сервере: массив групп `{title, data}` с ограничениями длин (`title ≤ 100`, ключ/значение ≤ 500, всего групп ≤ 20). Не доверяй клиенту.
- **Honeypot** — поле `website` в теле: если непустое — молча `{"success":true}`, но в Telegram ничего не отправляется.
- **Rate-limit** in-memory `Map<ip, {count, resetAt}>`: 3 запроса в минуту с одного IP. Срабатывает до zod-валидации. Map обнуляется при перезапуске функции — на Vercel с холодными стартами это нормально; для multi-instance нужен `@upstash/ratelimit` (см. roadmap).
- **Экранирование Markdown** значений через `src/utils/escapeMarkdown.ts` (`*` `_` `` ` `` `[` `]`), чтобы пользовательский ввод не ломал форматирование Telegram и не вставлял ссылки.
- **Ограничение длины сообщения**: `MAX_MESSAGE_LENGTH = 3000` (Telegram limit 4096, запас под заголовки).
- При правках маршрута не дублируй проверки и не ослабляй лимиты без причины; не логируй `TELEGRAM_BOT_TOKEN`.

## Переменные окружения

См. `example.env.local`. Критичные для работы:

- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_PHONE_NUMBER`, `NEXT_PUBLIC_TG_CHANNEL`, `NEXT_PUBLIC_VK_PUBLIC`, `NEXT_PUBLIC_IG_PROFILE` — публичные, читаются и клиентом, и сервером.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — только сервер (`/api/send-form`).

Локально — копируй `example.env.local` → `.env.local` (в `.gitignore`). Без Telegram-переменных падает `/api/send-form`.

## Замечания про Next.js-настройки (неочевидное)

- `next.config.ts`: кэш `_next/image` на год (`Cache-Control: public, max-age=31536000, immutable`) для локальных изображений; `minimumCacheTTL` 1 неделя; форматы AVIF/WebP.
- `output: "standalone"` + `Dockerfile` (node:24-alpine, multi-stage). При правках Docker имей в виду: в prod-образ не копируется `node_modules` целиком — копируются `.next`, `package.json`, `public`.
- `next.config.ts` использует `export default` (не `module.exports`) — требование Next 16.
- Turbopack по умолчанию для `dev` и `build`. Кастомного `webpack`-конфига нет — Turbopack работает «из коробки». Dev-сервер пишет в `.next/dev`, build — в `.next`. Метрики `First Load JS` убраны из build-вывода в Next 16.
- `src/app/sitemap.ts` и `src/app/robots.ts` — metadata routes (App Router). В Next 15.1.6 default export должен быть **функцией**, возвращающей объект/массив (не самим объектом) — иначе build падает с `Default export is missing`. В Next 16 это ограничение снято, но функции оставлены как есть. `robots.ts` закрывает `/api` через `Disallow`.

## Рефакторинг и новая функциональность

- Сначала изучай существующую архитектуру, потом предлагай изменения. Мелкие последовательные правки вместо больших переписываний.
- Не вводи новые абстракции/обёртки/директории без реальной необходимости. Если задача решается правкой в существующем файле — делай там.
- Новые зависимости — только с веской причиной (например, заменить то, чего нет в коробке Next.js/React). Сначала подумай, нельзя ли обойтись `Image`, `fetch`, `useEffect`, zustand.
- Использовать современные возможности Next.js/React стоит, если это реально улучшает проект; не тащи Server Components/Server Actions туда, где уже работает клиентский компонент, без явного выигрыша.
- Не меняй структуру каталогов без явной необходимости.
- Не добавляй явно тестовый фреймворк, если не запрошено отдельной задачей.

## Требования к качеству

- Перед завершением задачи: `npm run lint` и `npx tsc --noEmit` должны проходить без ошибок. Если возможно — `npm run build`.
- TypeScript в `strict`-режиме: без `any` без обоснования, без неиспользуемых импортов, типы экспортируемых сущностей описаны явно.
- Сохраняй существующий стиль: двойные кавычки в строках, точки с запятой, default-экспорты,семантичные названия.
- Любые новые публичные тексты в UI — на русском. Имена переменных/функций/файлов — на английском.
- Не комментируй код, если не запрошено; объяснения и планы — в чате/коммит-сообщениях на русском, не в исходниках.

## Известные баги / roadmap (опционально)

- **Отправка формы в dev-режиме не работает** — нужен отдельный дебаг-сессия. Проверить: корректность honeypot-поля, клиентскую валидацию zod 4, вызов `sendToTelegram`, payload, ответ `/api/send-form`.

### Возможные оптимизации bundle (отложенные)

- **Локализация `react-phone-number-input`** — сейчас пакет содержит все страны. Можно ограничить только `ru`-локалью, если библиотека это поддерживает, либо заменить на лёгкий кастомный tel-input с `libphonenumber-js`.
- **Ревизия `swiper`** — слайдер занимает значительную часть bundle. Варианты:
  - оставить `swiper` (уже v14);
  - заменить на CSS `scroll-snap` + `overflow-x: auto` (нативно, без JS, но теряются стрелки/пагинация из коробки);
  - упростить до горизонтального скролла с кастомными точками.
  Решение требует UX-валидации.

## Git/релизы

Репозиторий личный, явных правил по веткам/PR/релизам нет. Не делай коммитов, пока не попросят. Не пушь, не создавай PR без явного запроса.

