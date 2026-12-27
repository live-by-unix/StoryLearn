# StoryLearn

**AI-powered multilingual reading and writing education platform.**

Learn languages through original AI-generated stories, summary writing,
CEFR-based assessments, and personalized feedback.

- 🌐 Website: https://storylearn-now.pages.dev
- 💻 Repository: https://github.com/live-by-unix/StoryLearn
- 📦 Version: 1.0.0

## What it does

StoryLearn teaches languages through a complete read → write → feedback loop:

1. Pick a language (12 supported) and a CEFR level (A0-–C3+).
2. Pick a genre (11 genres) and story length (short / medium / long).
3. Groq generates an **original story** in your target language.
4. Read it with clickable vocabulary, definitions, translations, saved-word
   review, and browser text-to-speech narration.
5. Write a **summary in the language you're learning** (autosaved drafts).
6. Groq grades your summary against the actual story across six weighted
   categories, with corrections, vocabulary suggestions, and exercises.
7. StoryLearn tracks your progress and estimates your writing CEFR level
   from multiple submissions (an AI-based estimate, not a certification).

## Features

- 12 languages · 18 difficulty levels (A0-–C3+) · 11 genres · 3 story lengths
- Original Groq-generated stories with structured metadata (vocabulary,
  characters, events, comprehension points, internal reference summary)
- Interactive reader: tap-to-define vocabulary, save words, TTS narration,
  reading progress
- Summary writer with autosave drafts, word/character counts
- Detailed assessments: overall score /100, six category scores, corrections,
  feedback, exercises, estimated writing level
- Progress dashboard, grade history, vocabulary manager, learning analytics
- Clerk authentication (email + Google when configured)
- Cloudflare Pages Functions API + Cloudflare D1 persistence
- Per-user D1-backed rate limiting on all expensive operations

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, hand-rolled CSS design system |
| AI | Groq (`openai/gpt-oss-20b` by default) — server-side only |
| Auth | Clerk (`@clerk/react` frontend, `jose` JWKS verification backend) |
| Backend | Cloudflare Pages Functions |
| Database | Cloudflare D1 (SQLite) |
| Hosting | Cloudflare Pages (`storylearn-now`) |
| Tests | Vitest + Testing Library |

## Quick start

```bash
git clone https://github.com/live-by-unix/StoryLearn.git
cd StoryLearn
npm install
cp .env.example .env   # fill in VITE_CLERK_PUBLISHABLE_KEY
npm run dev            # frontend on http://localhost:5173
```

For the full stack locally (functions + D1), see
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Configuration

| Variable | Where | Secret? |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | frontend build env | No (public) |
| `GROQ_API_KEY` | Pages Functions env | **Yes** |
| `GROQ_MODEL` | Pages Functions env | No |
| `CLERK_SECRET_KEY` | Pages Functions env | **Yes** |
| `CLERK_PUBLISHABLE_KEY` | Pages Functions env | No |
| `DB` | D1 binding | — |
| `RATE_LIMITS` | optional JSON overrides | No |

See [docs/INSTALLATION.md](docs/INSTALLATION.md) and
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for complete setup instructions.

## API overview

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/stories/generate` | Generate a story (rate-limited 5/hr) |
| GET | `/api/stories/:id` | Fetch a story + learner-facing metadata |
| POST | `/api/summaries/submit` | Store a summary |
| POST | `/api/summaries/:id/grade` | Grade a summary (rate-limited 10/hr) |
| GET | `/api/assessments/:summaryId` | Fetch assessment + feedback |
| GET/POST | `/api/vocabulary` | List / save vocabulary |
| DELETE | `/api/vocabulary/:id` | Remove a saved word |
| GET | `/api/progress` | Learning progress aggregates |
| GET | `/api/history` | Story/assessment history |
| GET/PUT | `/api/user/settings` | Profile + learning defaults |
| GET | `/api/health` | Health check |

Full details: [docs/API.md](docs/API.md)

## Documentation

- [Architecture](docs/ARCHITECTURE.md) · [Installation](docs/INSTALLATION.md) ·
  [Development](docs/DEVELOPMENT.md) · [Deployment](docs/DEPLOYMENT.md)
- [API](docs/API.md) · [Database](docs/DATABASE.md) ·
  [Authentication](docs/AUTHENTICATION.md) · [Security](docs/SECURITY.md)
- [Rate limiting](docs/RATE-LIMITING.md) · [AI grading](docs/AI-GRADING.md) ·
  [CEFR](docs/CEFR.md)
- [Licensing](docs/LICENSING.md) · [Contributing](docs/CONTRIBUTING.md)

## Testing

```bash
npm test          # vitest: unit + component + function tests
npm run build     # production build into dist/
```

## License

- **Software**: [BSD 3-Clause](LICENSE) © live-by-unix
- **Original educational content** (docs, example content authored for the
  project): [CC0 1.0 Universal](CONTENT-LICENSE)
- User-generated summaries remain the property of their authors.
- AI-generated stories/feedback are produced by Groq and are subject to
  Groq's terms; StoryLearn makes no unsupported copyright claims over them.
- Third-party dependencies retain their own licenses.

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md). Issues and pull requests
are welcome at https://github.com/live-by-unix/StoryLearn.
