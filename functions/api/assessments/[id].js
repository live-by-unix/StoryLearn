import { json, err, handle } from '../../_lib/http.js';
import { guard } from '../../_lib/guard.js';
import { queryOne } from '../../_lib/db.js';

// GET /api/assessments/:summaryId — returns the assessment for a summary,
// its story context, and the learner's previous best score on that story.
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const summaryId = context.params.id;
  if (!summaryId || summaryId.length > 64) return err(400, 'Invalid id');

  const row = await queryOne(
    context.env.DB,
    `SELECT a.id, a.summary_id, a.story_id, a.overall_score, a.category_scores,
            a.feedback, a.corrections, a.estimated_cefr, a.created_at,
            s.content AS summary_content, s.word_count,
            st.title, st.language, st.cefr_level, st.genre, st.length
     FROM assessments a
     JOIN summaries s ON s.id = a.summary_id
     JOIN stories st ON st.id = a.story_id
     WHERE a.summary_id = ? AND a.clerk_user_id = ?`,
    [summaryId, userId]
  );
  if (!row) return err(404, 'Assessment not found');

  const prev = await queryOne(
    context.env.DB,
    `SELECT a.overall_score, a.created_at
     FROM assessments a
     JOIN summaries s ON s.id = a.summary_id
     WHERE a.story_id = ? AND a.clerk_user_id = ? AND a.summary_id != ?
     ORDER BY a.overall_score DESC LIMIT 1`,
    [row.story_id, userId, summaryId]
  );

  let categoryScores = {};
  let feedback = {};
  let corrections = [];
  try { categoryScores = JSON.parse(row.category_scores || '{}'); } catch {}
  try { feedback = JSON.parse(row.feedback || '{}'); } catch {}
  try { corrections = JSON.parse(row.corrections || '[]'); } catch {}

  return json({
    assessment: {
      id: row.id,
      summary_id: row.summary_id,
      story_id: row.story_id,
      overall_score: row.overall_score,
      category_scores: categoryScores,
      feedback,
      corrections,
      estimated_cefr: row.estimated_cefr,
      created_at: row.created_at,
    },
    summary: {
      content: row.summary_content,
      word_count: row.word_count,
    },
    story: {
      id: row.story_id,
      title: row.title,
      language: row.language,
      cefr_level: row.cefr_level,
      genre: row.genre,
      length: row.length,
    },
    previous: prev ? { overall_score: prev.overall_score, created_at: prev.created_at } : null,
  });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  return err(405, 'Method not allowed');
}
