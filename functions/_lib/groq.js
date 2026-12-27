// Groq AI service: story generation and summary assessment.
// All AI calls happen server-side; the Groq API key never reaches the browser.

import {
  LANGUAGE_NAMES, CEFR_LEVELS, CEFR_ORDER, CEFR_DESCRIPTIONS, LENGTH_WORDS,
  ASSESSMENT_CATEGORIES, CATEGORY_WEIGHTS,
} from './constants.js';
import { recordAiUsage } from './ratelimit.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 60_000;

export class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

async function chatCompletion(env, { system, user, maxTokens = 4000, temperature = 0.8, reasoningEffort }) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) throw new AiError('AI service is not configured', 503);
  const model = env.GROQ_MODEL || 'openai/gpt-oss-20b';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature,
        max_tokens: maxTokens,
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    if (e?.name === 'AbortError') throw new AiError('AI request timed out', 504);
    throw new AiError(`AI provider unreachable: ${e?.message || e}`, 502);
  }
  clearTimeout(timer);

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`Groq error ${res.status}: ${body.slice(0, 300)}`);
    let detail = '';
    try {
      const parsed = JSON.parse(body);
      detail = parsed?.error?.message || parsed?.error?.type || '';
    } catch { /* ignore */ }
    const suffix = detail ? `: ${String(detail).slice(0, 200)}` : '';
    if (res.status === 429) throw new AiError(`AI provider rate limit reached, try again shortly${suffix}`, 429);
    if (res.status === 401 || res.status === 403) throw new AiError(`AI provider authentication failed (HTTP ${res.status})${suffix}`, 502);
    throw new AiError(`AI provider error (HTTP ${res.status})${suffix}`, 502);
  }

  const data = await res.json();
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  if (!content || typeof content !== 'string') {
    throw new AiError(`AI returned an empty response (finish_reason: ${choice?.finish_reason || 'unknown'})`, 502);
  }
  return { content, model, usage: data.usage || {}, finishReason: choice?.finish_reason };
}

// Run an AI call with up to `attempts` tries. Retries on transient provider
// errors and on malformed/empty model output (the model occasionally
// truncates JSON when reasoning consumes the token budget).
async function withRetry(fn, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn(i);
    } catch (e) {
      lastErr = e;
      if (e instanceof AiError && (e.status === 429 || e.status === 401 || e.status === 403 || e.status === 503)) {
        throw e; // don't retry auth/config/rate errors
      }
    }
  }
  throw lastErr;
}

// Extract the first JSON object from model output, tolerating code fences
// and leading/trailing prose.
export function extractJson(text) {
  if (typeof text !== 'string') return null;
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  try { return JSON.parse(t); } catch { /* continue */ }
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(t.slice(start, end + 1)); } catch { return null; }
}

// ---------- Story generation ----------

function storySystemPrompt() {
  return `You are StoryLearn, an expert language educator and creative writer.
You write original graded-reader stories for language learners and return ONLY valid JSON.
Rules:
- Write entirely in the requested target language.
- Match vocabulary, grammar, and sentence complexity strictly to the requested CEFR level.
- The story must be original, coherent, and self-contained.
- Vocabulary entries must be real words that appear in the story.
- Definitions must be written in the target language (simple, level-appropriate).
- Translations (when possible) are in English.
- reference_summary is an internal answer key for graders; keep it accurate and complete.`;
}

function storyUserPrompt({ language, cefr_level, genre, length, topic }) {
  const langName = LANGUAGE_NAMES[language] || language;
  const topicLine = topic ? `\nTopic hint from the learner: ${topic}` : '';
  const levelDesc = CEFR_DESCRIPTIONS[cefr_level] || cefr_level;
  return `Generate a ${genre} story for a language learner.

Target language: ${langName} (code: ${language})
CEFR level: ${cefr_level} — ${levelDesc}
Genre: ${genre}
Length: ${LENGTH_WORDS[length]}
${topicLine}

Return a single JSON object with EXACTLY this structure:
{
  "title": "story title in ${langName}",
  "content": "the full story in ${langName}, paragraphs separated by blank lines",
  "vocabulary": [
    {"word": "target-language word", "definition": "simple ${langName} definition", "translation": "English meaning"}
  ],
  "characters": ["character names or short descriptions"],
  "main_events": ["ordered list of the main plot events"],
  "key_points": ["comprehension points a reader must understand"],
  "reference_summary": "an accurate ${langName} summary of the story for internal grading"
}

Provide 8-15 vocabulary entries. content must be at least 200 words.`;
}

export function validateStory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const content = typeof raw.content === 'string' ? raw.content.trim() : '';
  if (!title || title.length > 200) return null;
  if (!content || content.length < 200 || content.length > 30000) return null;
  const vocabulary = Array.isArray(raw.vocabulary)
    ? raw.vocabulary
        .filter((v) => v && typeof v.word === 'string' && typeof v.definition === 'string')
        .slice(0, 30)
        .map((v) => ({
          word: String(v.word).slice(0, 100),
          definition: String(v.definition).slice(0, 500),
          translation: typeof v.translation === 'string' ? v.translation.slice(0, 300) : null,
        }))
    : [];
  const strArr = (x, n = 30) =>
    Array.isArray(x) ? x.filter((i) => typeof i === 'string').slice(0, n).map((i) => i.slice(0, 500)) : [];
  return {
    title,
    content,
    vocabulary,
    characters: strArr(raw.characters, 15),
    main_events: strArr(raw.main_events, 20),
    key_points: strArr(raw.key_points, 20),
    reference_summary: typeof raw.reference_summary === 'string' ? raw.reference_summary.slice(0, 8000) : '',
  };
}

export async function generateStory(env, userId, config) {
  const baseTokens = config.length === 'long' ? 8000 : config.length === 'medium' ? 6000 : 4000;
  const result = await withRetry(async (attempt) => {
    const res = await chatCompletion(env, {
      system: storySystemPrompt(),
      user: storyUserPrompt(config),
      maxTokens: attempt === 0 ? baseTokens : baseTokens + 4000,
      temperature: 0.85,
      reasoningEffort: 'low',
    });
    const parsed = extractJson(res.content);
    const story = parsed ? validateStory(parsed) : null;
    if (!story) throw new AiError('AI returned an invalid story response', 502);
    return { ...res, story };
  });
  await recordAiUsage(env, userId, 'story_generate', result.model, result.usage);
  return result.story;
}

// ---------- Summary assessment ----------

const CATEGORY_GUIDE = ASSESSMENT_CATEGORIES
  .map((k) => `${k} (${CATEGORY_WEIGHTS[k]}%)`)
  .join(', ');

function gradingSystemPrompt() {
  return `You are StoryLearn's expert writing assessor. You grade a language learner's story summary against the actual story text.
Rules:
- Evaluate ONLY against the provided story. Never invent story details.
- Score each category 0-100. Be rigorous but fair.
- Distinguish clearly between: misunderstanding the story, omitting important events, grammar errors, weak vocabulary, and poor sentence construction.
- incorrect_sentences must quote the learner's actual sentences verbatim and provide corrections.
- Write all feedback in English, except quoted corrected sentences which should be in the target language.
- estimated_cefr is your estimate of the learner's overall writing proficiency: one of ${CEFR_LEVELS.join(', ')}.
- Return ONLY valid JSON.`;
}

function gradingUserPrompt({ language, cefr_level, story, summary }) {
  const langName = LANGUAGE_NAMES[language] || language;
  return `Target language: ${langName} (code: ${language})
Learner's target CEFR level: ${cefr_level}

STORY TITLE: ${story.title}
STORY:
${story.content}

INTERNAL REFERENCE SUMMARY (for your grading accuracy only):
${story.reference_summary || '(none)'}

LEARNER'S SUMMARY (in ${langName}):
${summary}

Grade this summary. Return a single JSON object with EXACTLY this structure:
{
  "category_scores": {
    "comprehension": 0-100,
    "grammar": 0-100,
    "vocabulary": 0-100,
    "sentence_structure": 0-100,
    "completeness": 0-100,
    "cefr_appropriateness": 0-100
  },
  "explanation": "2-4 sentence overall assessment",
  "did_well": ["specific strengths"],
  "missed": ["specific omissions or misunderstandings"],
  "incorrect_sentences": [
    {"original": "learner's exact sentence", "corrected": "fixed sentence in ${langName}", "explanation": "why", "category": "grammar|vocabulary|sentence_structure|comprehension"}
  ],
  "vocabulary_alternatives": ["stronger word choices the learner could have used, in ${langName}"],
  "grammar_recommendations": ["actionable grammar advice"],
  "suggested_exercises": ["2-4 concrete practice exercises"],
  "estimated_cefr": "${CEFR_LEVELS.join('|')}",
  "next_steps": ["recommended next learning steps"]
}

Categories and weights: ${CATEGORY_GUIDE}.`;
}

function clampScore(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

// Deterministic aggregation: the overall score is computed from the
// per-category scores using fixed weights, never trusted from the model.
export function computeOverallScore(categoryScores) {
  let total = 0;
  for (const key of ASSESSMENT_CATEGORIES) {
    total += clampScore(categoryScores?.[key]) * CATEGORY_WEIGHTS[key];
  }
  return Math.round(total / 100);
}

export function validateAssessment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cs = raw.category_scores && typeof raw.category_scores === 'object' ? raw.category_scores : {};
  const categoryScores = {};
  for (const key of ASSESSMENT_CATEGORIES) {
    categoryScores[key] = clampScore(cs[key]);
  }
  const strArr = (x, n = 12) =>
    Array.isArray(x) ? x.filter((i) => typeof i === 'string' && i.trim()).slice(0, n).map((i) => i.slice(0, 1000)) : [];
  const estimated = typeof raw.estimated_cefr === 'string' && CEFR_ORDER[raw.estimated_cefr] !== undefined
    ? raw.estimated_cefr
    : null;
  const corrections = Array.isArray(raw.incorrect_sentences)
    ? raw.incorrect_sentences.slice(0, 20).map((c) => ({
        category: typeof c?.category === 'string' ? c.category.slice(0, 50) : 'grammar',
        original: typeof c?.original === 'string' ? c.original.slice(0, 2000) : '',
        corrected: typeof c?.corrected === 'string' ? c.corrected.slice(0, 2000) : '',
        explanation: typeof c?.explanation === 'string' ? c.explanation.slice(0, 1000) : '',
      })).filter((c) => c.original || c.corrected)
    : [];
  return {
    category_scores: categoryScores,
    overall_score: computeOverallScore(categoryScores),
    explanation: typeof raw.explanation === 'string' ? raw.explanation.slice(0, 4000) : '',
    did_well: strArr(raw.did_well),
    missed: strArr(raw.missed),
    vocabulary_alternatives: strArr(raw.vocabulary_alternatives),
    grammar_recommendations: strArr(raw.grammar_recommendations),
    suggested_exercises: strArr(raw.suggested_exercises),
    next_steps: strArr(raw.next_steps),
    corrections,
    estimated_cefr: estimated,
  };
}

export async function gradeSummary(env, userId, { language, cefr_level, story, summary }) {
  const result = await withRetry(async (attempt) => {
    const res = await chatCompletion(env, {
      system: gradingSystemPrompt(),
      user: gradingUserPrompt({ language, cefr_level, story, summary }),
      maxTokens: attempt === 0 ? 6000 : 8000,
      temperature: 0.3,
    });
    const parsed = extractJson(res.content);
    const assessment = parsed ? validateAssessment(parsed) : null;
    if (!assessment) throw new AiError('AI returned an invalid assessment response', 502);
    return { ...res, assessment };
  });
  await recordAiUsage(env, userId, 'summary_grade', result.model, result.usage);
  return result.assessment;
}

// ---------- Writing-level estimation ----------
// Deterministic: maps the numeric CEFR order of recent per-submission
// estimates to a level. Requires at least `minSamples` graded submissions
// before a level is reported, so a single result never sets the level.

export function estimateWritingLevel(estimatedCefrs) {
  const vals = (estimatedCefrs || [])
    .filter((c) => CEFR_ORDER[c] !== undefined)
    .map((c) => CEFR_ORDER[c]);
  if (vals.length < 2) return null;
  const recent = vals.slice(-10);
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const min = Math.min(...Object.values(CEFR_ORDER));
  const max = Math.max(...Object.values(CEFR_ORDER));
  const rounded = Math.max(min, Math.min(max, Math.round(avg)));
  return Object.keys(CEFR_ORDER).find((k) => CEFR_ORDER[k] === rounded) || null;
}
