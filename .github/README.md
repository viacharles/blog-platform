# Deployment workflows

The workflows deploy only the project affected by a push to `main`:

- `deploy-admin.yml`: `apps/admin-web/**` and shared frontend configuration to `blog-admin-web` Pages.
- `deploy-public.yml`: `apps/public-web/**` and shared frontend configuration to `blog-platform` Pages.
- `deploy-api-worker.yml`: `apps/api-worker/**` to the `blog-api-worker` Worker.

## GitHub repository secrets

Add these repository secrets under **Settings → Secrets and variables → Actions**:

```text
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

The API token needs permission to deploy Pages projects and Workers. Keep the existing Worker runtime secrets (`RESEND_API_KEY`, `RESEND_FROM`, and so on) in Cloudflare; they are not GitHub Actions secrets.

## Cloudflare Pages

Disable automatic production deployments in the two Pages projects after enabling these workflows. Otherwise a push can trigger both the Pages Git integration and the matching GitHub Actions workflow.

The `blog-platform` project name in `deploy-public.yml` must match the existing public Pages project name. Update it if the Cloudflare project uses a different name.
