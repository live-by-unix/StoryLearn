# Contributing

Thanks for helping improve StoryLearn!

## Getting started

```bash
git clone https://github.com/live-by-unix/StoryLearn.git
cd StoryLearn
npm install
npm run dev
```

## Workflow

1. Create a branch: `git checkout -b feat/your-change`
2. Make your change following the conventions in
   [DEVELOPMENT.md](DEVELOPMENT.md).
3. Run `npm test` and `npm run build` — both must pass.
4. Commit with a clear message and open a pull request.

## Rules

- **No secrets, ever.** Never commit API keys, `.env` files, or
  `keys.txt`. Frontend code may only contain public values (the Clerk
  publishable key).
- **Every API route** must authenticate via `guard()`, validate input,
  and enforce ownership in SQL.
- **New AI operations** need their own rate-limit bucket in
  `functions/_lib/ratelimit.js` + `DEFAULT_LIMITS`.
- **Keep licenses accurate**: code changes stay BSD-3-Clause; do not
  relicense user content.
- Be kind and constructive in issues and reviews.

## Reporting bugs & requesting features

Use GitHub Issues: https://github.com/live-by-unix/StoryLearn/issues
