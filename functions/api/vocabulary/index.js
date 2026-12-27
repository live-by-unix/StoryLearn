import { json, err, readJson, handle, HttpError } from '../../_lib/http.js';
import { guard, rateLimited } from '../../_lib/guard.js';
import { checkRateLimit } from '../../_lib/ratelimit.js';
import { queryAll, run, queryOne } from '../../_lib/db.js';
import { LANGUAGES } from '../../_lib/constants.js';

// GET /api/vocabulary?language=&q=
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const url = new URL(context.request.url);
  const language = url.searchParams.get('language') || '';
  const q = (url.searchParams.get('q') || '').slice(0, 100);

  const conditions = ['v.clerk_user_id = ?'];
  const params = [userId];
  if (language && LANGUAGES.includes(language)) {
    conditions.push('v.language = ?');
    params.push(language);
  }
  if (q) {
    conditions.push('(v.word LIKE ? OR v.definition LIKE ? OR v.translation LIKE ?)');
    const like = `%${q.replace(/[%_]/g, '')}%`;
    params.push(like, like, like);
  }

  const rows = await queryAll(
    context.env.DB,
    `SELECT v.id, v.word, v.definition, v.translation, v.language, v.source_story_id,
            v.created_at, st.title AS story_title
     FROM vocabulary v
     LEFT JOIN stories st ON st.id = v.source_story_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY v.created_at DESC
     LIMIT 500`,
    params
  );
  return json({ vocabulary: rows });
});

// POST /api/vocabulary — { word, definition?, translation?, language, source_story_id? }
export const onRequestPost = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const rl = await checkRateLimit(context.env, userId, 'vocabulary_save');
  if (!rl.allowed) return rateLimited(rl, 'Vocabulary save limit reached. Please try again later.');

  const body = await readJson(context.request);
  const { word, definition, translation, language, source_story_id } = body;

  if (typeof word !== 'string' || !word.trim() || word.length > 100) {
    throw new HttpError(400, 'word is required (max 100 characters)');
  }
  if (!LANGUAGES.includes(language)) throw new HttpError(400, 'Invalid language');
  if (definition !== undefined && definition !== null && (typeof definition !== 'string' || definition.length > 1000)) {
    throw new HttpError(400, 'Invalid definition');
  }
  if (translation !== undefined && translation !== null && (typeof translation !== 'string' || translation.length > 500)) {
    throw new HttpError(400, 'Invalid translation');
  }
  if (source_story_id !== undefined && source_story_id !== null) {
    if (typeof source_story_id !== 'string' || source_story_id.length > 64) {
      throw new HttpError(400, 'Invalid source_story_id');
    }
    const owns = await queryOne(
      context.env.DB,
      `SELECT id FROM stories WHERE id = ? AND clerk_user_id = ?`,
      [source_story_id, userId]
    );
    if (!owns) return err(404, 'Source story not found');
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await run(
    context.env.DB,
    `INSERT INTO vocabulary (id, clerk_user_id, word, definition, translation, language, source_story_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(clerk_user_id, word, language) DO UPDATE SET
       definition = excluded.definition,
       translation = excluded.translation,
       source_story_id = excluded.source_story_id`,
    [id, userId, word.trim(), definition ?? null, translation ?? null, language,
     source_story_id ?? null, now]
  );

  const saved = await queryOne(
    context.env.DB,
    `SELECT id, word, definition, translation, language, source_story_id, created_at
     FROM vocabulary WHERE clerk_user_id = ? AND word = ? AND language = ?`,
    [userId, word.trim(), language]
  );

  return json({ vocabulary: saved }, 201);
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'POST') return onRequestPost(context);
  return err(405, 'Method not allowed');
}
