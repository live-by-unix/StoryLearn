# Development

## Project layout

```
├── index.html              Vite entry
├── public/                 favicon, robots.txt, sitemap.xml
├── src/
│   ├── main.jsx            React root, theme init
│   ├── App.jsx             routes + auth bridge
│   ├── index.css           design system (light/dark themes)
│   ├── lib/
│   │   ├── config.js       languages, CEFR, genres, categories
│   │   ├── api.js          fetch wrapper + Clerk token provider
│   │   └── env.js          public env config
│   ├── components/         Layout, ScoreRing
│   └── pages/              Landing, Dashboard, Learn, Reader, Write,
│                           Results, Vocabulary, Progress, History, Settings
├── functions/              Cloudflare Pages Functions
│   ├── _middleware.js      security headers + CORS
│   ├── _lib/               auth, db, groq, ratelimit, http, guard, constants
│   └── api/                REST endpoints
├── migrations/             D1 SQL migrations
├── tests/                  vitest suites
└── docs/                   this documentation
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server (frontend only) |
| `npm run build` | Production build → `dist/` |
| `npm test` / `npm run test:watch` | Vitest |
| `npx wrangler pages dev dist` | Serve `dist/` + Functions locally |
| `npx wrangler d1 migrations apply <db> --local` | Apply migrations to local D1 |

## Local full-stack development

1. `npm run build`
2. `npx wrangler pages dev dist --d1 DB=storylearn-db`
   - Uses `functions/` automatically when run from the project root.
   - Provide env vars via `.dev.vars` (gitignored pattern — create it
     locally): `GROQ_API_KEY`, `GROQ_MODEL`, `CLERK_PUBLISHABLE_KEY`.
3. For local D1: `npx wrangler d1 migrations apply storylearn-db --local`
   and bind with `--d1 DB=<database-id-or-name>`.

The Vite dev server proxies nothing by default — for UI-only work use
`npm run dev` and mock or point `apiFetch` at a deployed backend.

## Code conventions

- Plain JSX, no UI framework. Shared constants live in
  `src/lib/config.js` (frontend) and `functions/_lib/constants.js`
  (backend — authoritative for validation).
- All backend SQL uses prepared statements via `functions/_lib/db.js`.
- Errors are sanitized by `handle()` in `functions/_lib/http.js` — never
  return stack traces or provider details to clients.
- New API routes: add a file under `functions/api/…`, wrap handlers with
  `handle()`, and authenticate via `guard()` from `_lib/guard.js`.

## Testing

- `tests/` — vitest, jsdom. Frontend component tests mock `src/lib/api.js`.
- Backend libs (`functions/_lib/*`) are plain ESM and unit-tested directly
  with fake D1 bindings (see `tests/ratelimit.test.js`).
- Groq calls are exercised through `validateStory` / `validateAssessment` /
  `extractJson` unit tests; live calls require real credentials.
