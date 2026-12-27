import { json, err, readJson, handle, HttpError } from '../../_lib/http.js';
import { guard } from '../../_lib/guard.js';
import { queryOne, run } from '../../_lib/db.js';

// POST /api/summaries/submit — { story_id, content }
// Stores a learner's summary draft submission. Grading is a separate step.
export const onRequestPost = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const body = await readJson(context.request);
  const { story_id, content } = body;

  if (typeof story_id !== 'string' || story_id.length > 64) {
    throw new HttpError(400, 'story_id is required');
  }
  if (typeof content !== 'string' || content.trim().length < 10 || content.length > 20000) {
    throw new HttpError(400, 'Summary must be between 10 and 20,000 characters');
  }

  const story = await queryOne(
    context.env.DB,
    `SELECT id FROM stories WHERE id = ? AND clerk_user_id = ?`,
    [story_id, userId]
  );
  if (!story) return err(404, 'Story not found');

  const trimmed = content.trim();
  const wordCount = trimmed.split(/\s+/).length;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await run(
    context.env.DB,
    `INSERT INTO summaries (id, story_id, clerk_user_id, content, word_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, story_id, userId, trimmed, wordCount, now]
  );

  return json({
    summary: { id, story_id, word_count: wordCount, created_at: now },
  }, 201);
});

export async function onRequest(context) {
  if (context.request.method === 'POST') return onRequestPost(context);
  return err(405, 'Method not allowed');
}
