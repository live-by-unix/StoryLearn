import { json, err, handle } from '../../../_lib/http.js';
import { guard, rateLimited } from '../../../_lib/guard.js';
import { checkRateLimit } from '../../../_lib/ratelimit.js';
import { queryOne, queryAll, run } from '../../../_lib/db.js';
import { gradeSummary, AiError, estimateWritingLevel } from '../../../_lib/groq.js';

// POST /api/summaries/:id/grade — grade a stored summary with Groq,
// persist the assessment, and update the learner's progress.
export const onRequestPost = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const summaryId = context.params.id;
  if (!summaryId || summaryId.length > 64) return err(400, 'Invalid summary id');

  const summary = await queryOne(
    context.env.DB,
    `SELECT s.id, s.story_id, s.content, s.word_count, s.created_at,
            st.title, st.language, st.cefr_level, st.content AS story_content,
            st.reference_metadata
     FROM summaries s
     JOIN stories st ON st.id = s.story_id
     WHERE s.id = ? AND s.clerk_user_id = ?`,
    [summaryId, userId]
  );
  if (!summary) return err(404, 'Summary not found');

  // Idempotent: if this summary was already graded, return the existing result.
  const existing = await queryOne(
    context.env.DB,
    `SELECT id FROM assessments WHERE summary_id = ? AND clerk_user_id = ?`,
    [summaryId, userId]
  );
  if (existing) {
    return json({ assessment: { id: existing.id, summary_id: summaryId, already_graded: true } });
  }

  const rl = await checkRateLimit(context.env, userId, 'summary_grade');
  if (!rl.allowed) return rateLimited(rl, 'Grading limit reached (10/hour). Please try again later.');

  let meta = {};
  try { meta = JSON.parse(summary.reference_metadata || '{}'); } catch { meta = {}; }

  const storyForGrading = {
    title: summary.title,
    content: summary.story_content,
    reference_summary: meta.reference_summary || '',
  };

  let assessment;
  try {
    assessment = await gradeSummary(context.env, userId, {
      language: summary.language,
      cefr_level: summary.cefr_level,
      story: storyForGrading,
      summary: summary.content,
    });
  } catch (e) {
    if (e instanceof AiError) return err(e.status, e.message);
    throw e;
  }

  const assessmentId = crypto.randomUUID();
  const now = new Date().toISOString();

  await run(
    context.env.DB,
    `INSERT INTO assessments
       (id, summary_id, story_id, clerk_user_id, overall_score, category_scores, feedback, corrections, estimated_cefr, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      assessmentId, summaryId, summary.story_id, userId,
      assessment.overall_score,
      JSON.stringify(assessment.category_scores),
      JSON.stringify({
        explanation: assessment.explanation,
        did_well: assessment.did_well,
        missed: assessment.missed,
        vocabulary_alternatives: assessment.vocabulary_alternatives,
        grammar_recommendations: assessment.grammar_recommendations,
        suggested_exercises: assessment.suggested_exercises,
        next_steps: assessment.next_steps,
      }),
      JSON.stringify(assessment.corrections),
      assessment.estimated_cefr,
      now,
    ]
  );

  // ---- Deterministic progress update ----
  const gradedCountRow = await queryOne(
    context.env.DB,
    `SELECT COUNT(*) AS n FROM assessments WHERE clerk_user_id = ?`,
    [userId]
  );
  const gradedCount = gradedCountRow?.n ?? 1;

  const avgRow = await queryOne(
    context.env.DB,
    `SELECT AVG(overall_score) AS avg_score FROM assessments WHERE clerk_user_id = ?`,
    [userId]
  );
  const avgScore = avgRow?.avg_score ?? assessment.overall_score;

  const storiesRow = await queryOne(
    context.env.DB,
    `SELECT COUNT(DISTINCT story_id) AS n FROM summaries WHERE clerk_user_id = ?`,
    [userId]
  );
  const totalStories = storiesRow?.n ?? 1;

  const cefrRows = await queryAll(
    context.env.DB,
    `SELECT estimated_cefr FROM assessments
     WHERE clerk_user_id = ? AND estimated_cefr IS NOT NULL
     ORDER BY created_at DESC LIMIT 10`,
    [userId]
  );
  const estimatedCefr = estimateWritingLevel(cefrRows.map((r) => r.estimated_cefr));

  const vocabRow = await queryOne(
    context.env.DB,
    `SELECT COUNT(*) AS n FROM vocabulary WHERE clerk_user_id = ?`,
    [userId]
  );

  await run(
    context.env.DB,
    `INSERT INTO learning_progress (clerk_user_id, estimated_cefr, total_stories, average_score, total_words_learned, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(clerk_user_id) DO UPDATE SET
       estimated_cefr = excluded.estimated_cefr,
       total_stories = excluded.total_stories,
       average_score = excluded.average_score,
       total_words_learned = excluded.total_words_learned,
       updated_at = excluded.updated_at`,
    [userId, estimatedCefr, totalStories, Math.round(avgScore * 100) / 100,
     vocabRow?.n ?? 0, now]
  );

  return json({
    assessment: {
      id: assessmentId,
      summary_id: summaryId,
      story_id: summary.story_id,
      overall_score: assessment.overall_score,
      category_scores: assessment.category_scores,
      feedback: {
        explanation: assessment.explanation,
        did_well: assessment.did_well,
        missed: assessment.missed,
        vocabulary_alternatives: assessment.vocabulary_alternatives,
        grammar_recommendations: assessment.grammar_recommendations,
        suggested_exercises: assessment.suggested_exercises,
        next_steps: assessment.next_steps,
      },
      corrections: assessment.corrections,
      estimated_cefr: assessment.estimated_cefr,
      created_at: now,
      submissions_graded: gradedCount,
    },
  }, 201);
});

export async function onRequest(context) {
  if (context.request.method === 'POST') return onRequestPost(context);
  return err(405, 'Method not allowed');
}
