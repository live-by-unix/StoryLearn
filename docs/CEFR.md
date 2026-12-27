# CEFR levels

StoryLearn uses the **Common European Framework of Reference for Languages**
(CEFR) — the international standard for describing language proficiency.

| Level | Name | StoryLearn behavior |
|---|---|---|
| A1 | Beginner | Basic vocabulary, short sentences, simple grammar |
| A2 | Elementary | Everyday language, common expressions, basic past/future tenses |
| B1 | Intermediate | More complex narratives, descriptions, opinions, varied grammar |
| B2 | Upper Intermediate | Detailed stories, idiomatic expressions, nuanced vocabulary |
| C1 | Advanced | Sophisticated narratives, advanced vocabulary, literary expressions |
| C2 | Proficient | Near-native complexity, subtle meanings, stylistic nuance |

## How levels are used

- **Story generation**: the level is passed to Groq, which calibrates
  vocabulary, grammar complexity, and narrative sophistication.
- **Assessment**: `cefr_appropriateness` (10% of the grade) measures whether
  the learner's summary matches their target level.
- **Writing-level estimate**: each graded summary yields a per-submission
  `estimated_cefr`; `learning_progress.estimated_cefr` is the deterministic
  average of recent estimates (minimum two submissions).

## Important disclaimer

The estimated writing level is an **AI-based estimate for practice
purposes**. It is not an official CEFR certification and does not replace
formal assessment.
