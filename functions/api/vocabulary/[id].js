import { json, err, handle } from '../../_lib/http.js';
import { guard } from '../../_lib/guard.js';
import { run } from '../../_lib/db.js';

// DELETE /api/vocabulary/:id — ownership enforced in the WHERE clause.
export const onRequestDelete = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const id = context.params.id;
  if (!id || id.length > 64) return err(400, 'Invalid id');

  const res = await run(
    context.env.DB,
    `DELETE FROM vocabulary WHERE id = ? AND clerk_user_id = ?`,
    [id, userId]
  );
  if (!res.meta?.changes) return err(404, 'Vocabulary entry not found');
  return json({ deleted: true });
});

export async function onRequest(context) {
  if (context.request.method === 'DELETE') return onRequestDelete(context);
  return err(405, 'Method not allowed');
}
