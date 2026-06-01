# Blog API Server

ASP.NET Core Web API for the local blog CMS.

## Local Setup

1. Start the local PostgreSQL container from the repo root:

```bash
cp .env.example .env
# Edit .env and choose a local BLOG_DB_PASSWORD.
docker compose up -d blog-db
```

The compose file maps PostgreSQL to `localhost:5433` to avoid colliding with other local databases.

2. Configure the API connection string with user-secrets:

```bash
cd apps/api-server
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:BlogDb" "Host=localhost;Port=5433;Database=blog_cms;Username=viacharles;Password=YOUR_LOCAL_BLOG_DB_PASSWORD"
dotnet user-secrets set "AdminWebOrigin" "http://localhost:4200"
```

3. Configure the seed admin account without committing secrets:

```bash
export BLOG_ADMIN_EMAIL="admin@example.com"
export BLOG_ADMIN_PASSWORD="replace-with-a-strong-local-password"
```

## Database Migrations

Install the EF CLI if needed:

```bash
dotnet tool install --global dotnet-ef
```

Create and apply the initial migration:
Apply migrations:

```bash
cd apps/api-server
dotnet ef database update
```

The API also calls `Database.MigrateAsync()` during startup, so pending migrations are applied when the server starts.

## Run

```bash
cd apps/api-server
dotnet run
```

The API listens on `http://localhost:5144` by default.

## Endpoints

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/articles`
- `GET /api/articles/{id}`
- `POST /api/articles`
- `PUT /api/articles/{id}`
- `POST /api/articles/{id}/publish`
- `POST /api/articles/{id}/unpublish`
- `DELETE /api/articles/{id}`
- `POST /api/uploads/images`

Uploaded images are stored under `wwwroot/uploads` and returned as public URLs.
