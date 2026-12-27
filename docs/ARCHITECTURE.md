# Architecture

StoryLearn is a static SPA backed by Cloudflare Pages Functions and D1.

```
┌────────────────────────────────────────────────────────────┐
│ Browser (React SPA, Vite build → dist/)                    │
│  Clerk React SDK · React Router · fetch /api/*             │
└──────────────────────────┬─────────────────────────────────┘
                           │ HTTPS + Clerk Bearer token
┌──────────────────────────▼─────────────────────────────────┐
│ Cloudflare Pages — storylearn-now.pages.dev                │
│  functions/_middleware.js   security headers, CORS         │
│  functions/api/**           route handlers                 │
│  functions/_lib/            auth, db, groq, ratelimit, ... │
└───────┬──────────────────────────────┬─────────────────────┘
        │ env.DB (D1 binding)           │ fetch
┌───────▼──────────┐          ┌─────────▼──────────┐
│ Cloudflare D1    │          │ Groq API           │
│ stories, summaries,        │ chat completions,  │
│ assessments, vocabulary,   │ JSON mode          │
│ progress, usage_limits,    │                    │
│ ai_usage, user_profiles    │                    │
└──────────────────┘          └────────────────────┘
        ▲
        │ JWKS verification (RS256)
┌───────┴──────────┐
│ Clerk            │  frontend API host derived from the
│ (auth provider)  │  publishable key; session JWT verified
└──────────────────┘  server-side with jose
```

## Request flow — story generation

1. `LearnPage` POSTs `/api/stories/generate` with language, CEFR, genre,
   length, optional topic.
2. `_middleware.js` adds security headers; CORS allows same-origin +
   `ALLOWED_ORIGINS`.
3. `guard()` verifies the Clerk JWT (`jose` + remote JWKS, issuer = Clerk
   frontend API) and applies the general 120 req/min quota.
4. `story_generate` quota (5/hour/user) is checked in D1 `usage_limits`.
5. Input is validated against the constant lists.
6. `groq.js` calls Groq chat completions with a JSON-mode prompt; output is
   extracted, validated, and sanitized.
7. The story + internal `reference_metadata` are inserted into D1.
8. Response returns the story (reference summary stays server-side).

## Request flow — grading

1. `WritePage` POSTs `/api/summaries/submit` (story ownership verified,
   word count computed server-side).
2. `POST /api/summaries/:id/grade` re-checks ownership, applies the
   `summary_grade` quota (10/hour), calls Groq with story + summary +
   CEFR level.
3. Category scores are validated; the overall score is computed
   deterministically from the fixed weights — the model never supplies it.
4. Assessment + feedback + corrections are persisted; `learning_progress`
   is recomputed from all of the user's assessments, and the estimated
   writing CEFR is derived from recent per-submission estimates
   (minimum two samples required).

## Key design decisions

- **Secrets server-side only.** `GROQ_API_KEY` and `CLERK_SECRET_KEY` are
  Pages env bindings; the browser only ever sees the Clerk publishable key.
- **Ownership everywhere.** Every query filters on `clerk_user_id` derived
  from the verified token — never from request input.
- **Durable quotas.** Rate limits live in D1 (`usage_limits`), keyed by
  verified user id, so they survive edge-isolate recycling.
- **Deterministic scoring.** Aggregation and CEFR estimation are plain code,
  not model output.
- **No reference-summary leak.** `GET /api/stories/:id` strips
  `reference_summary` from metadata.
