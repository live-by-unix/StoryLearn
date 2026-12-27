# Installation

## Prerequisites

- Node.js 20+ and npm
- A Cloudflare account (for deployment)
- A [Clerk](https://clerk.com) application
- A [Groq](https://console.groq.com) API key

## 1. Clone and install

```bash
git clone https://github.com/live-by-unix/StoryLearn.git
cd StoryLearn
npm install
```

## 2. Frontend environment

Create `.env` (gitignored):

```bash
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

The publishable key is public by design — it is safe in the frontend
bundle. The app also ships a working default for the project's Clerk
instance; override it if you run your own Clerk app.

## 3. Backend environment (Cloudflare Pages Functions)

Set these on the Pages project (`storylearn-now`) under
**Settings → Variables and Secrets**, or via the API/wrangler:

| Name | Type | Value |
|---|---|---|
| `GROQ_API_KEY` | Secret | your Groq key |
| `GROQ_MODEL` | Plaintext | `openai/gpt-oss-20b` |
| `CLERK_PUBLISHABLE_KEY` | Plaintext | your Clerk publishable key |
| `CLERK_SECRET_KEY` | Secret | your Clerk secret key |
| `DB` | D1 binding | bound to the StoryLearn D1 database |

`CLERK_SECRET_KEY` is currently used for completeness/future backend Clerk
APIs; session verification itself uses the publishable key's JWKS endpoint.

## 4. Database

```bash
# create the D1 database (once)
npx wrangler d1 create storylearn-db

# apply migrations
npx wrangler d1 migrations apply storylearn-db --remote
```

See [docs/DATABASE.md](DATABASE.md).

## 5. Clerk configuration

In the Clerk dashboard:

- Enable **Email** sign-in (required).
- Enable **Google** OAuth if you want the Google button (configure the
  Google credentials in Clerk → Social connections).
- Add your production domain (`storylearn-now.pages.dev`) and
  `http://localhost:5173` to **Allowed origins / redirect URLs** as needed.

## 6. Groq configuration

- Create an API key at https://console.groq.com/keys.
- The default model is `openai/gpt-oss-20b`; set `GROQ_MODEL` to any Groq
  chat model that supports JSON mode if you want a different one.

## 7. Run locally

Frontend only:

```bash
npm run dev
```

Full stack (build + Pages Functions + local D1):

```bash
npm run build
npx wrangler pages dev dist --d1 DB=<local-db-name>
npx wrangler d1 migrations apply <db-name> --local
```

See [docs/DEVELOPMENT.md](DEVELOPMENT.md) for details.
