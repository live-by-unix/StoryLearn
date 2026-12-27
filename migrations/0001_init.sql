-- StoryLearn D1 schema (migration 0001)

CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL UNIQUE,
  display_name TEXT,
  default_language TEXT NOT NULL DEFAULT 'en',
  default_cefr_level TEXT NOT NULL DEFAULT 'A1',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL,
  language TEXT NOT NULL,
  cefr_level TEXT NOT NULL,
  genre TEXT NOT NULL,
  length TEXT NOT NULL,
  topic TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  reference_metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_stories_user ON stories(clerk_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS summaries (
  id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL,
  content TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_summaries_story ON summaries(story_id);
CREATE INDEX IF NOT EXISTS idx_summaries_user ON summaries(clerk_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY,
  summary_id TEXT NOT NULL UNIQUE REFERENCES summaries(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  clerk_user_id TEXT NOT NULL,
  overall_score INTEGER NOT NULL,
  category_scores TEXT NOT NULL DEFAULT '{}',
  feedback TEXT NOT NULL DEFAULT '{}',
  corrections TEXT NOT NULL DEFAULT '[]',
  estimated_cefr TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_assessments_user ON assessments(clerk_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_story ON assessments(story_id);

CREATE TABLE IF NOT EXISTS vocabulary (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL,
  word TEXT NOT NULL,
  definition TEXT,
  translation TEXT,
  language TEXT NOT NULL,
  source_story_id TEXT REFERENCES stories(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(clerk_user_id, word, language)
);
CREATE INDEX IF NOT EXISTS idx_vocab_user ON vocabulary(clerk_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vocab_lang ON vocabulary(clerk_user_id, language);

CREATE TABLE IF NOT EXISTS learning_progress (
  clerk_user_id TEXT PRIMARY KEY,
  estimated_cefr TEXT,
  total_stories INTEGER NOT NULL DEFAULT 0,
  average_score REAL NOT NULL DEFAULT 0,
  total_words_learned INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS usage_limits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clerk_user_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(clerk_user_id, operation, window_start)
);
CREATE INDEX IF NOT EXISTS idx_usage_lookup ON usage_limits(clerk_user_id, operation, window_start);

CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clerk_user_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  model TEXT,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage(clerk_user_id, created_at DESC);
