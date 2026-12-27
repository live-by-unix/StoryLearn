import { json, handle } from '../_lib/http.js';
import { guard } from '../_lib/guard.js';
import { queryAll } from '../_lib/db.js';

// GET /api/history — all of the user's stories with summary/assessment summary info.
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const rows = await queryAll(
    context.env.DB,
    `SELECT st.id, st.title, st.language, st.cefr_level, st.genre, st.length,
            st.created_at,
            (SELECT COUNT(*) FROM summaries su WHERE su.story_id = st.id AND su.clerk_user_id = st.clerk_user_id) AS summary_count,
            (SELECT a.overall_score FROM assessments a
              JOIN summaries su2 ON su2.id = a.summary_id
              WHERE su2.story_id = st.id AND a.clerk_user_id = st.clerk_user_id
              ORDER BY a.overall_score DESC LIMIT 1) AS latest_score,
            (SELECT a.estimated_cefr FROM assessments a
              JOIN summaries su3 ON su3.id = a.summary_id
              WHERE su3.story_id = st.id AND a.clerk_user_id = st.clerk_user_id
              ORDER BY a.created_at DESC LIMIT 1) AS estimated_cefr,
            (SELECT a.summary_id FROM assessments a
              JOIN summaries su4 ON su4.id = a.summary_id
              WHERE su4.story_id = st.id AND a.clerk_user_id = st.clerk_user_id
              ORDER BY a.overall_score DESC LIMIT 1) AS latest_summary_id
     FROM stories st
     WHERE st.clerk_user_id = ?
     ORDER BY st.created_at DESC
     LIMIT 200`,
    [userId]
  );

  return json({ stories: rows });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  return json({ error: 'Method not allowed' }, 405);
}
