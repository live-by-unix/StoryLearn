# CEFR levels

StoryLearn uses an extended **Common European Framework of Reference**
scale — 18 difficulty levels from extremely easy to extremely hard.

| Code | Name | Difficulty |
|---|---|---|
| A0- | Pre-Beginner | Extremely easy — isolated words, labels, pictures; single-word responses |
| A0 | Absolute Beginner | Extremely easy — single words, very short phrases, present tense only |
| A0+ | Novice Starter | Very easy — two-to-four-word phrases, formulaic chunks, heavy repetition |
| A1 | Beginner | Very easy — basic vocabulary, short sentences |
| A1+ | Elementary Plus | Easy — longer sentences, common expressions |
| A2 | Elementary | Easy–moderate — everyday language, basic tenses |
| A2+ | Pre-Intermediate | Moderate — connected sentences, frequent phrases |
| B1 | Intermediate | Moderate — complex narratives, descriptions, opinions |
| B1+ | Upper-Basic | Moderate–challenging — richer vocabulary, hypothesis language |
| B2 | Upper Intermediate | Challenging — detailed stories, idiomatic expressions |
| B2+ | Advanced-Basic | Challenging+ — complex syntax, abstract topics |
| C1 | Advanced | Hard — sophisticated narratives, literary expressions |
| C1+ | Proficient Plus | Very hard — subtle meaning, stylistic devices |
| C2- | Upper-Proficient | Very hard — sophisticated control, rare non-native slips |
| C2 | Proficient | Extremely hard — near-native complexity, stylistic nuance |
| C2+ | Near-Native Expert | Extremely hard+ — literary mastery, rare vocabulary, implicit meaning |
| C3 | Native Mastery | Beyond benchmark — native-level idiom, register control |
| C3+ | Virtuoso | Ultimate — literary experimentation, rhetorical mastery beyond native benchmarks |

## How levels are used

- **Story generation**: the level plus its descriptor is passed to Groq,
  which calibrates vocabulary, grammar complexity, and narrative
  sophistication.
- **Assessment**: `cefr_appropriateness` (10% of the grade) measures
  whether the learner's summary matches their target level.
- **Writing-level estimate**: each graded summary yields a per-submission
  `estimated_cefr`; `learning_progress.estimated_cefr` is the deterministic
  average of recent estimates mapped back onto this scale (minimum two
  submissions).

## Important disclaimer

The estimated writing level is an **AI-based estimate for practice
purposes**. It is not an official CEFR certification and does not replace
formal assessment.
