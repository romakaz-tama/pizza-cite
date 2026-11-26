# Деплой

Код одинаковый для всех вариантов, меняются только переменные окружения.

| Переменная | Обязательна | Назначение |
|---|---|---|
| `DATABASE_URL` | да (в проде) | строка подключения PostgreSQL |
| `ADMIN_PASSWORD` | да | пароль панели `/admin` |
| `ADMIN_SESSION_SECRET` | желательно | ключ подписи сессий (≥ 32 символа) |
| `ADMIN_USER` | нет | логин, по умолчанию `admin` |
| `NEXT_PUBLIC_SITE_URL` | да | публичный адрес сайта (для SEO/OG) |
| `DEMO_MODE` | нет | по умолчанию включён: плашка «Демо», заказы не принимаются. `0` — боевой режим |
| `DB_PREPARE` | нет | `1` только при прямом подключении к PG без пулера |

---

## Этап 1. Бесплатно: Vercel + Neon

Стоимость 0 ₸. Хватает на запуск и первые сотни заказов в день.

1. **База.** Зарегистрируйтесь на [neon.tech](https://neon.tech) и создайте проект в ближайшем регионе (Frankfurt). Скопируйте **pooled** connection string (хост с `-pooler`).
2. **Схема и меню.** Выполните локально один раз:
   ```bash
   DATABASE_URL="postgres://…-pooler…/neondb?sslmode=require" npm run db:setup
   ```
3. **Хостинг.** На [vercel.com](https://vercel.com) выберите *Add New → Project* и импортируйте репозиторий `pizza-cite`. Framework определится сам. Добавьте переменные из таблицы выше и нажмите Deploy.
4. **Домен.** В *Settings → Domains* добавьте свой домен; HTTPS подключится автоматически.

Каждый push в `main` деплоит прод, каждый PR получает preview-ссылку.

**Альтернативы бесплатного этапа:** Supabase вместо Neon (тоже чистый Postgres); Render или Railway вместо Vercel (через `Dockerfile`).

Ограничения бесплатных тарифов: Neon засыпает после 5 минут простоя (первый запрос после этого на ~0,5 с медленнее); у Vercel Hobby в условиях использования есть ограничение на коммерческое использование. Когда пойдут реальные продажи, переходите на Pro ($20/мес) или на этап 2.

---

## Этап 2. Бюджетно: свой VPS (~5–10 $/мес)

Подойдёт любой VPS с 2 ГБ RAM: Hetzner, DigitalOcean, PS Cloud, Hoster.kz. Сервер в Казахстане ускорит отклик для алматинцев.

```bash
# на сервере (Ubuntu), Docker уже установлен
git clone https://github.com/romakaz-tama/pizza-cite.git && cd pizza-cite/deploy
cat > .env <<EOF
DOMAIN=pizza.example.kz
POSTGRES_PASSWORD=$(openssl rand -hex 16)
ADMIN_PASSWORD=$(openssl rand -base64 12)
ADMIN_SESSION_SECRET=$(openssl rand -hex 32)
EOF
docker compose up -d --build
curl -s https://pizza.example.kz/api/health   # {"status":"ok"}
```

Стек: PostgreSQL 17 + приложение + Caddy (автоматический HTTPS от Let's Encrypt). Миграции применяются при старте контейнера. Первичное наполнение меню: выполните `npm run db:setup` с `DATABASE_URL`, указывающим на этот сервер (через SSH-туннель), либо перенесите базу с Neon:

```bash
pg_dump "$NEON_URL" --no-owner --format=custom > dump.pgc
docker compose exec -T db pg_restore -U pizza -d pizza --no-owner --clean < dump.pgc
```

**Бэкапы обязательны.** Добавьте в cron ежедневный `pg_dump` и выгрузку в S3-совместимое хранилище.

---

## Этап 3. Высокая нагрузка / несколько городов

- **Приложение:** тот же Docker-образ в Kubernetes или на managed-платформе (Yandex Cloud Serverless Containers, Fly.io, AWS ECS), от 2 реплик за балансировщиком.
- **База:** managed PostgreSQL с репликой и PITR (Yandex MDB, AWS RDS, Neon Scale). Подключение через PgBouncer.
- **Кеш и rate limit:** Redis.
- **Статика и картинки:** CDN (Cloudflare) перед приложением.
- **Наблюдаемость:** Sentry (ошибки), uptime-монитор на `/api/health`, логи в Loki или Datadog.

Код при этом не меняется, нужны только инфраструктура и переменные окружения.

---

## Чек-лист перед запуском

- [ ] В Vercel задан `DEMO_MODE=0` (иначе заказы не принимаются)
- [ ] Заменены название, телефон и адрес самовывоза в `src/config/site.ts`
- [ ] Заданы сильные `ADMIN_PASSWORD` и `ADMIN_SESSION_SECRET`
- [ ] `/api/health` отвечает `{"status":"ok"}`
- [ ] Тестовый заказ проходит весь путь: оформление → админка → смена статусов
- [ ] Настроены бэкапы базы
- [ ] Опубликованы политика конфиденциальности и оферта (сайт собирает телефоны и адреса; закон РК «О персональных данных»)
