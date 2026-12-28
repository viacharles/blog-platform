# Blog API Worker

Cloudflare Worker API built with Hono. It keeps the existing frontend API paths and uses D1 for relational data and R2 for images.

## Local setup

```bash
cd apps/api-worker
npm install
npx wrangler d1 create blog-db
npx wrangler r2 bucket create blog-images
```

Copy the returned D1 `database_id` into `wrangler.jsonc`. Create `.dev.vars` for local-only values:

```text
RESEND_API_KEY=re_xxx
RESEND_FROM=Blog Admin <no-reply@example.com>
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=replace-with-a-strong-password
```

Apply the schema and start the Worker:

```bash
npm run db:migrate:local
npm run dev
```

The local API runs at `http://localhost:8787`.

## Production

```bash
npm run db:migrate:remote
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put RESEND_FROM
npx wrangler secret put SEED_ADMIN_EMAIL
npx wrangler secret put SEED_ADMIN_PASSWORD
npm run deploy
```

Set `ADMIN_WEB_ORIGIN`, `PUBLIC_WEB_ORIGIN`, and `PASSWORD_RESET_TOKEN_LIFETIME_MINUTES` in `wrangler.jsonc` or the Worker environment. The password reset link uses `ADMIN_WEB_ORIGIN`. Do not commit `.dev.vars` or secret values.

The first request seeds the admin user only when `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set and the `users` table is empty. Remove those two secrets after the initial seed.
