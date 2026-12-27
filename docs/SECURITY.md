# Security

## Secret management

- `GROQ_API_KEY` and `CLERK_SECRET_KEY` live only in Cloudflare Pages
  environment variables (secret type). They are never committed, never sent
  to the browser, and never appear in build output.
- The Clerk **publishable** key is public configuration — it is designed to
  be embedded in client code.
- `keys.txt`-style credential files must never be committed; `.gitignore`
  excludes `.env*` and `keys.txt`.

## Application security

- **Authentication**: every protected route verifies a Clerk RS256 session
  JWT against Clerk's JWKS with a pinned issuer (`functions/_lib/auth.js`).
- **Authorization**: ownership is enforced in SQL (`clerk_user_id = ?`)
  on every read/write — users cannot reach each other's stories, summaries,
  assessments, or vocabulary.
- **Injection**: 100% prepared statements; user input is validated against
  strict allowlists before use.
- **DoS / abuse**: 256 KiB body cap; D1-backed rate limits on AI operations
  (the expensive paths) and a general per-user API quota; IP-keyed limit on
  the unauthenticated health endpoint.
- **Headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy`, `Permissions-Policy` on all responses.
- **CORS**: restricted to same-origin plus an explicit `ALLOWED_ORIGINS`
  allowlist, only for `/api/*`.
- **Errors**: no stack traces, SQL, or provider payloads reach clients.
- **Data minimization**: the AI reference summary (answer key) is stored
  server-side only and stripped from API responses.

## Reporting

Report vulnerabilities privately via GitHub Security Advisories on
https://github.com/live-by-unix/StoryLearn rather than public issues.
