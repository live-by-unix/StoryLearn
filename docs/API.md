# API reference

Base URL: `https://storylearn-now.pages.dev` (or your Pages origin).

All endpoints except `GET /api/health` require a Clerk session token:

```
Authorization: Bearer <clerk-session-jwt>
```

The `__session` cookie is also accepted. The user identity is **always**
derived from the verified token — client-supplied user ids are ignored.

Errors are JSON: `{ "error": "message", ... }`. Rate-limited responses
include `retry_after_seconds`.

## Endpoints

### GET `/api/health`
No auth. IP rate-limited. Returns service status.

### POST `/api/stories/generate`
Body: `{ language, cefr_level, genre, length, topic? }`
- `language`: one of `en es fr de it pt ja ko zh nl ru ar`
- `cefr_level`: one of `A0- A0 A0+ A1 A1+ A2 A2+ B1 B1+ B2 B2+ C1 C1+ C2- C2 C2+ C3 C3+`
- `genre`: one of the 11 supported genres
- `length`: `short|medium|long`
- `topic`: optional string ≤200 chars

201 → `{ story: { id, language, cefr_level, genre, length, title, content, vocabulary, created_at } }`

Quota: **5/hour/user**.

### GET `/api/stories/:id`
200 → `{ story: { …, reference_metadata: { vocabulary, characters, main_events, key_points } } }`
The internal `reference_summary` is never returned.

### POST `/api/summaries/submit`
Body: `{ story_id, content }` — content 10–20,000 chars.
201 → `{ summary: { id, story_id, word_count, created_at } }`

### POST `/api/summaries/:id/grade`
Grades the stored summary with Groq, persists the assessment, updates
progress. Idempotent — re-grading returns the existing assessment.

201 → `{ assessment: { id, summary_id, story_id, overall_score,
category_scores, feedback, corrections, estimated_cefr, created_at } }`

Quota: **10/hour/user**.

### GET `/api/assessments/:summaryId`
200 → `{ assessment, summary, story, previous }` where `previous` is the
learner's best earlier score on the same story (for comparison).

### GET `/api/vocabulary?language=&q=`
200 → `{ vocabulary: [...] }` (max 500, searchable, filterable).

### POST `/api/vocabulary`
Body: `{ word, definition?, translation?, language, source_story_id? }`
Upserts on `(user, word, language)`. Quota: **60/hour/user**.

### DELETE `/api/vocabulary/:id`
200 → `{ deleted: true }`. Ownership enforced.

### GET `/api/progress`
200 → `{ progress: { estimated_cefr, total_stories, average_score,
total_words_learned, updated_at }, stats: {...} }`

### GET `/api/history`
200 → `{ stories: [...] }` each with `summary_count`, `latest_score`,
`estimated_cefr`, `latest_summary_id`.

### GET `/api/user/settings`
200 → `{ settings: { display_name, default_language, default_cefr_level } }`
(auto-creates the profile row on first call)

### PUT `/api/user/settings`
Body: any of `{ display_name, default_language, default_cefr_level }`.

## Status codes

`200` ok · `201` created · `400` validation · `401` unauthenticated ·
`404` not found / not owned · `405` wrong method · `413` body too large ·
`429` rate limited · `502/504` AI provider failure · `500` internal
