import { json, handle } from '../_lib/http.js';
import { guard } from '../_lib/guard.js';
import { queryOne, queryAll } from '../_lib/db.js';

// GET /api/progress — learning_progress row plus live aggregates.
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const progress = await queryOne(
    context.env.DB,
    `SELECT estimated_cefr, total_stories, average_score, total_words_learned, updated_at
     FROM learning_progress WHERE clerk_user_id = ?`,
    [userId]
  );

  const storyCount = await queryOne(
    context.env.DB,
    `SELECT COUNT(*) AS n FROM stories WHERE clerk_user_id = ?`,
    [userId]
  );
  const assessedCount = await queryOne(
    context.env.DB,
    `SELECT COUNT(*) AS n FROM assessments WHERE clerk_user_id = ?`,
    [userId]
  );
  const vocabCount = await queryOne(
    context.env.DB,
    `SELECT COUNT(*) AS n FROM vocabulary WHERE clerk_user_id = ?`,
    [userId]
  );

  return json({
    progress: progress
      ? { ...progress, total_words_learned: vocabCount?.n ?? progress.total_words_learned }
      : {
          estimated_cefr: null,
          total_stories: storyCount?.n ?? 0,
          average_score: 0,
          total_words_learned: vocabCount?.n ?? 0,
          updated_at: null,
        },
    stats: {
      stories_created: storyCount?.n ?? 0,
      summaries_graded: assessedCount?.n ?? 0,
    },
  });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  return json({ error: 'Method not allowed' }, 405);
}
