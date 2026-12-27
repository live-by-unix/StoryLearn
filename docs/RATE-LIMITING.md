# Rate limiting & usage protection

## Design

Limits are enforced in **D1** (`usage_limits` table) keyed by the **verified
Clerk user id** — clients cannot bypass quotas by changing identifiers.
Counters use fixed time windows and are updated with a single atomic
`INSERT … ON CONFLICT … DO UPDATE … RETURNING`, which is safe under
concurrent requests within a D1 isolate.

Unauthenticated endpoints (currently only `GET /api/health`) are limited by
`CF-Connecting-IP`.

## Default quotas

| Operation | Limit | Window | Table key |
|---|---:|---:|---|
| `api_general` (all authed API calls) | 120 | 1 min | user id |
| `story_generate` (Groq story) | 5 | 1 hour | user id |
| `summary_grade` (Groq grading) | 10 | 1 hour | user id |
| `vocabulary_save` | 60 | 1 hour | user id |

Exceeded → `HTTP 429` with `{ "error": ..., "retry_after_seconds": n }`.

## Configuration

Override any limit with the `RATE_LIMITS` Pages env variable (JSON):

```json
{
  "story_generate": { "limit": 3, "windowSeconds": 3600 },
  "api_general":   { "limit": 60,  "windowSeconds": 60 }
}
```

Unknown operations fall back to `api_general`.

## AI usage accounting

Every Groq call records `prompt_tokens` / `completion_tokens` / `model` /
`operation` into `ai_usage` (`functions/_lib/ratelimit.js →
recordAiUsage`), giving durable per-user token consumption history for
cost monitoring.

## Why D1 and not only edge counters

Edge/Cache API counters are approximate and per-colo; D1 gives durable,
globally consistent quota accounting for the expensive AI operations,
while the cheap general quota adds a second layer of abuse protection.
