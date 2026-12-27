# Authentication & security

## Clerk integration

**Frontend** — `@clerk/react`:

- `ClerkProvider` wraps the app (`src/main.jsx`) with the publishable key.
- `/sign-in` and `/sign-up` render Clerk's `<SignIn>`/`<SignUp>` components
  (email always; Google appears when enabled in the Clerk dashboard).
- `AuthBridge` (`src/App.jsx`) registers `getToken` with `apiFetch`, so
  every API call carries `Authorization: Bearer <session-jwt>`.
- Protected routes render only inside `<Show when="signed-in">`; signed-out users are
  redirected to `/sign-in`.
- `UserButton` provides profile + sign-out; Settings also has an explicit
  sign-out.

**Backend** — `functions/_lib/auth.js`:

- Extracts the Bearer token (or `__session` cookie).
- Verifies the RS256 JWT against Clerk's JWKS
  (`https://<frontend-api>/.well-known/jwks.json`), pinned to the Clerk
  issuer derived from the publishable key.
- `requireUser()` throws 401 when verification fails.
- The verified `sub` claim becomes `clerk_user_id` — it is never read from
  request bodies or params.

## Security measures

| Measure | Implementation |
|---|---|
| Secrets server-side | `GROQ_API_KEY`, `CLERK_SECRET_KEY` are Pages secrets; never in the bundle |
| JWT verification | `jose` + remote JWKS, issuer + algorithm pinned |
| Ownership | every SQL statement filters on verified `clerk_user_id` |
| SQL injection | prepared statements only (`_lib/db.js`) |
| Input validation | strict allowlists (language/CEFR/genre/length) + length caps |
| Body size | 256 KiB cap in `readJson` |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` via `_middleware.js` |
| CORS | same-origin + explicit `ALLOWED_ORIGINS` allowlist for `/api/*` |
| Error sanitization | `handle()` returns generic 500s; provider errors logged server-side only |
| Rate limiting | D1-backed per-user quotas on all expensive ops + IP limits on public endpoints |

## Threat notes

- The internal `reference_summary` (answer key) is stored in D1 but stripped
  from every API response.
- Assessment scores are computed by deterministic code from validated
  category scores — prompt injection in a learner's summary cannot inflate
  the overall score.
- Groq prompts treat story/summary content as data; the grading prompt
  instructs the model to evaluate only against the provided story.
