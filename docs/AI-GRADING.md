# AI grading

Two Groq services live in `functions/_lib/groq.js`. All calls are
server-side, JSON-mode, and time-bounded (60 s timeout, one provider call
per request).

## Story generation

Prompt contract → JSON:

```json
{
  "title": "…", "content": "…",
  "vocabulary": [{"word", "definition", "translation"}],
  "characters": [], "main_events": [], "key_points": [],
  "reference_summary": "internal answer key"
}
```

`validateStory()` enforces: non-empty title ≤200 chars, content 200–30,000
chars, ≤30 sanitized vocabulary entries. Malformed output → 502, nothing is
stored.

## Summary assessment

The grader receives: target language, learner CEFR level, the **full story
text**, the **internal reference summary**, and the learner's summary.

Prompt contract → JSON with `category_scores`, `explanation`, `did_well`,
`missed`, `incorrect_sentences[]`, `vocabulary_alternatives`,
`grammar_recommendations`, `suggested_exercises`, `estimated_cefr`,
`next_steps`.

### Deterministic scoring

The model returns per-category scores only. `computeOverallScore()` applies
the fixed weights and produces the /100 total:

| Category | Weight |
|---|---:|
| Reading comprehension | 25% |
| Grammar | 20% |
| Vocabulary | 15% |
| Sentence structure | 15% |
| Summary completeness | 15% |
| CEFR appropriateness | 10% |

`validateAssessment()` clamps every category to 0–100, whitelists
`estimated_cefr` to A1–C2, and caps array lengths.

### Error taxonomy surfaced to learners

Corrections carry a `category` distinguishing: `comprehension`
(misunderstanding), `completeness` (omissions), `grammar`,
`vocabulary`, `sentence_structure`.

### Writing-level estimation

`estimateWritingLevel()` maps the learner's recent per-submission
`estimated_cefr` values (last 10) to a level by numeric average. It returns
`null` until **two** graded submissions exist — a single result never sets
the level. The UI labels it an AI-based estimate, not a certification.

## Failure handling

- Provider 429 → `429` to client with retry hint.
- Timeouts / unreachable → `504`/`502`.
- Malformed JSON or schema violations → `502` "invalid response".
- Token usage persisted to `ai_usage` for every call.
