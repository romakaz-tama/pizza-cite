# Pizza Almaty — сайт доставки пиццы

Интернет-магазин пиццерии: меню с вариантами (размер, тесто, добавки), корзина, оформление доставки и самовывоза, страница статуса заказа и панель оператора.

> Название и бизнес-правила (минимальный заказ, стоимость доставки, часы работы) задаются в одном файле: [`src/config/site.ts`](src/config/site.ts).

## Быстрый старт (локально, без установки PostgreSQL)

```bash
npm install
cp .env.example .env.local      # задайте ADMIN_PASSWORD
npm run db:setup                # миграции + демо-меню во встроенную PGlite (./.data)
npm run dev                     # http://localhost:3000
```

Панель заказов: http://localhost:3000/admin (логин `admin`, пароль из `ADMIN_PASSWORD`).

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер |
| `npm run build && npm start` | продакшн-сборка и запуск |
| `npm run lint` / `typecheck` / `test` | ESLint, TypeScript, Vitest |
| `npm run db:generate` | создать SQL-миграцию после правки `schema.ts` |
| `npm run db:setup` | применить миграции и залить демо-меню |

## Стек

Next.js 16 (App Router, React 19) · TypeScript strict · Tailwind CSS 4 · PostgreSQL + Drizzle ORM · Zod · Zustand · Vitest · Docker.

## Документация

- [Архитектура](docs/ARCHITECTURE.md): слои, модель данных, ключевые решения
- [Деплой](docs/DEPLOY.md): бесплатный старт (Vercel + Neon) и переезд на VPS/облако
- [Дорожная карта](docs/ROADMAP.md): онлайн-оплата, SMS-вход, зоны доставки и прочее
