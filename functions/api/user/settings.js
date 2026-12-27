import { json, err, readJson, handle, HttpError } from '../../_lib/http.js';
import { guard } from '../../_lib/guard.js';
import { queryOne, run } from '../../_lib/db.js';
import { LANGUAGES, CEFR_LEVELS } from '../../_lib/constants.js';

async function ensureProfile(env, userId) {
  let p = await queryOne(
    env.DB,
    `SELECT * FROM user_profiles WHERE clerk_user_id = ?`,
    [userId]
  );
  if (!p) {
    await run(
      env.DB,
      `INSERT INTO user_profiles (id, clerk_user_id, display_name, default_language, default_cefr_level, created_at, updated_at)
       VALUES (?, ?, NULL, 'en', 'A1', ?, ?)`,
      [crypto.randomUUID(), userId, new Date().toISOString(), new Date().toISOString()]
    );
    p = await queryOne(env.DB, `SELECT * FROM user_profiles WHERE clerk_user_id = ?`, [userId]);
  }
  return p;
}

// GET /api/user/settings
export const onRequestGet = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;
  const profile = await ensureProfile(context.env, userId);
  return json({
    settings: {
      display_name: profile.display_name,
      default_language: profile.default_language,
      default_cefr_level: profile.default_cefr_level,
    },
  });
});

// PUT /api/user/settings — { default_language?, default_cefr_level?, display_name? }
export const onRequestPut = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const body = await readJson(context.request);
  const profile = await ensureProfile(context.env, userId);

  const updates = {};
  if (body.default_language !== undefined) {
    if (!LANGUAGES.includes(body.default_language)) throw new HttpError(400, 'Invalid language');
    updates.default_language = body.default_language;
  }
  if (body.default_cefr_level !== undefined) {
    if (!CEFR_LEVELS.includes(body.default_cefr_level)) throw new HttpError(400, 'Invalid CEFR level');
    updates.default_cefr_level = body.default_cefr_level;
  }
  if (body.display_name !== undefined) {
    if (body.display_name !== null && (typeof body.display_name !== 'string' || body.display_name.length > 100)) {
      throw new HttpError(400, 'Invalid display_name');
    }
    updates.display_name = body.display_name;
  }
  if (Object.keys(updates).length === 0) throw new HttpError(400, 'No valid fields to update');

  const now = new Date().toISOString();
  await run(
    context.env.DB,
    `UPDATE user_profiles SET
       default_language = COALESCE(?, default_language),
       default_cefr_level = COALESCE(?, default_cefr_level),
       display_name = COALESCE(?, display_name),
       updated_at = ?
     WHERE clerk_user_id = ?`,
    [
      updates.default_language ?? null,
      updates.default_cefr_level ?? null,
      updates.display_name ?? null,
      now,
      userId,
    ]
  );

  const updated = await ensureProfile(context.env, userId);
  return json({
    settings: {
      display_name: updated.display_name,
      default_language: updated.default_language,
      default_cefr_level: updated.default_cefr_level,
    },
  });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'PUT') return onRequestPut(context);
  return err(405, 'Method not allowed');
}
