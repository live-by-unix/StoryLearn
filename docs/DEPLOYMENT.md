# Deployment

StoryLearn deploys to **Cloudflare Pages** as project `storylearn-now`
(https://storylearn-now.pages.dev) with **Pages Functions** and a **D1**
database.

## One-time provisioning

```bash
# 1. Create the D1 database
npx wrangler d1 create storylearn-db
# → note the database_id

# 2. Apply migrations
npx wrangler d1 migrations apply storylearn-db --remote

# 3. Create the Pages project (or use the dashboard / API)
npx wrangler pages project create storylearn-now --production-branch=main
```

## Environment variables & secrets

Set on the Pages project (Production environment):

| Name | Type |
|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | plaintext (build-time) |
| `GROQ_API_KEY` | **secret** |
| `GROQ_MODEL` | plaintext |
| `CLERK_PUBLISHABLE_KEY` | plaintext |
| `CLERK_SECRET_KEY` | **secret** |

Dashboard: **Workers & Pages → storylearn-now → Settings → Variables and
Secrets → Add**. Mark secrets as *Secret* so they are encrypted and never
shown again.

## D1 binding

**Settings → Functions → D1 database bindings → Add binding**:

- Variable name: `DB`
- D1 database: `storylearn-db`

## Deploy

**Git integration (recommended):** push to `main`; Cloudflare builds with
`npm run build` and auto-detects `functions/`.

**Direct upload:**

```bash
npm run build
npx wrangler pages deploy dist --project-name=storylearn-now
```

## Post-deploy verification

```bash
curl https://storylearn-now.pages.dev/api/health
# → {"status":"ok","service":"storylearn","version":"1.0.0",...}
```

Then in the browser: sign up/in via Clerk, generate a story, submit a
summary, and confirm the assessment persists (check `/api/history`).

## CI alternative

Any CI can run `npm run build && wrangler pages deploy dist
--project-name=storylearn-now` with a `CLOUDFLARE_API_TOKEN` secret.
