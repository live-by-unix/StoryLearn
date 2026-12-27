import { json, err, handle } from '../../_lib/http.js';
import { guard } from '../../_lib/guard.js';
import { queryOne } from '../../_lib/db.js';

// GET /api/stories/:id — returns the story plus learner-facing metadata.
// The internal reference_summary is NEVER exposed before a summary is graded.
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const id = context.params.id;
  if (!id || id.length > 64) return err(400, 'Invalid story id');

  const row = await queryOne(
    context.env.DB,
    `SELECT id, language, cefr_level, genre, length, topic, title, content, reference_metadata, created_at
     FROM stories WHERE id = ? AND clerk_user_id = ?`,
    [id, userId]
  );
  if (!row) return err(404, 'Story not found');

  let meta = {};
  try { meta = JSON.parse(row.reference_metadata || '{}'); } catch { meta = {}; }

  return json({
    story: {
      id: row.id,
      language: row.language,
      cefr_level: row.cefr_level,
      genre: row.genre,
      length: row.length,
      title: row.title,
      content: row.content,
      created_at: row.created_at,
      reference_metadata: {
        vocabulary: meta.vocabulary || [],
        characters: meta.characters || [],
        main_events: meta.main_events || [],
        key_points: meta.key_points || [],
      },
    },
  });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  return err(405, 'Method not allowed');
}
