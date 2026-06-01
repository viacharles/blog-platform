# Blog Monorepo

Minimal blog CMS monorepo.

## Apps

- `apps/public-web`: Angular visitor-facing site, configured for SSG.
- `apps/admin-web`: Angular CSR admin CMS with TipTap editing.
- `apps/api-server`: ASP.NET Core Web API with PostgreSQL, cookie auth, article CRUD, and image uploads.

## Install

Use an even-numbered Node.js LTS release. This repo includes `.nvmrc` with Node 24.

```bash
nvm use
npm install
```

## Admin Web

```bash
npm run start:admin
npm run build:admin
npm run test:admin
```

The admin app expects the API at `http://localhost:5144/api` and uses an HttpOnly cookie session.

## API Server

```bash
cp .env.example .env
# Edit .env and choose a local BLOG_DB_PASSWORD.
docker compose up -d blog-db

cd apps/api-server
dotnet restore
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:BlogDb" "Host=localhost;Port=5433;Database=blog_cms;Username=viacharles;Password=YOUR_LOCAL_BLOG_DB_PASSWORD"
export BLOG_ADMIN_EMAIL="admin@example.com"
export BLOG_ADMIN_PASSWORD="replace-with-a-strong-local-password"
dotnet ef database update
dotnet run
```

See `apps/api-server/appsettings.Development.example.json` for a local config shape. Do not commit real secrets.

## Public Web

```bash
npm run start:public
npm run build:public
```
