# Database (Cloudflare D1)

D1 is SQLite at the edge. The binding name in Pages Functions is `DB`.

## Schema — `migrations/0001_init.sql`

| Table | Purpose | Key columns |
|---|---|---|
| `user_profiles` | per-user settings | `clerk_user_id` UNIQUE, `default_language`, `default_cefr_level` |
| `stories` | generated stories | `clerk_user_id`, `language`, `cefr_level`, `genre`, `length`, `title`, `content`, `reference_metadata` (JSON incl. internal `reference_summary`) |
| `summaries` | learner summaries | `story_id` FK, `clerk_user_id`, `content`, `word_count` |
| `assessments` | grades | `summary_id` UNIQUE FK, `overall_score`, `category_scores` JSON, `feedback` JSON, `corrections` JSON, `estimated_cefr` |
| `vocabulary` | saved words | `clerk_user_id`, `word`, `definition`, `translation`, `language`, `source_story_id`; UNIQUE(user, word, language) |
| `learning_progress` | aggregates | PK `clerk_user_id`, `estimated_cefr`, `total_stories`, `average_score`, `total_words_learned` |
| `usage_limits` | rate-limit counters | UNIQUE(user, operation, window_start) |
| `ai_usage` | AI token accounting | `operation`, `model`, `prompt_tokens`, `completion_tokens` |

Indexes cover user+date lookups on every hot path.

## Rules

- All access via prepared statements (`functions/_lib/db.js`) — no string
  interpolation of user input.
- Every query filters `clerk_user_id` from the verified Clerk token.
- `reference_metadata.reference_summary` is stored but never serialized to
  the client.
- Migrations are plain SQL in `migrations/`; apply with
  `wrangler d1 migrations apply <db> --remote` (or `--local`).

## Local development

```bash
npx wrangler d1 create storylearn-db          # once
npx wrangler d1 migrations apply storylearn-db --local
npx wrangler pages dev dist --d1 DB=<database-name>
```
