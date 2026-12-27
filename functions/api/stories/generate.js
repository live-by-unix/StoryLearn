import { json, err, readJson, handle, HttpError } from '../../_lib/http.js';
import { guard, rateLimited } from '../../_lib/guard.js';
import { checkRateLimit } from '../../_lib/ratelimit.js';
import { generateStory, AiError } from '../../_lib/groq.js';
import { LANGUAGES, CEFR_LEVELS, GENRES, STORY_LENGTHS } from '../../_lib/constants.js';
import { run } from '../../_lib/db.js';

const onRequestPost = handle(async (context) => {
  const { userId, response } = await guard(context);
  if (response) return response;

  const rl = await checkRateLimit(context.env, userId, 'story_generate');
  if (!rl.allowed) return rateLimited(rl, 'Story generation limit reached (5/hour). Please try again later.');

  const body = await readJson(context.request);
  const { language, cefr_level, genre, length, topic } = body;

  if (!LANGUAGES.includes(language)) throw new HttpError(400, 'Invalid language');
  if (!CEFR_LEVELS.includes(cefr_level)) throw new HttpError(400, 'Invalid CEFR level');
  if (!GENRES.includes(genre)) throw new HttpError(400, 'Invalid genre');
  if (!STORY_LENGTHS.includes(length)) throw new HttpError(400, 'Invalid story length');
  if (topic !== undefined && (typeof topic !== 'string' || topic.length > 200)) {
    throw new HttpError(400, 'Topic must be a string of at most 200 characters');
  }

  let story;
  try {
    story = await generateStory(context.env, userId, {
      language, cefr_level, genre, length,
      topic: typeof topic === 'string' && topic.trim() ? topic.trim() : undefined,
    });
  } catch (e) {
    if (e instanceof AiError) return err(e.status, e.message);
    throw e;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const metadata = JSON.stringify({
    vocabulary: story.vocabulary,
    characters: story.characters,
    main_events: story.main_events,
    key_points: story.key_points,
    reference_summary: story.reference_summary,
  });

  await run(
    context.env.DB,
    `INSERT INTO stories (id, clerk_user_id, language, cefr_level, genre, length, topic, title, content, reference_metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, language, cefr_level, genre, length,
     typeof topic === 'string' ? topic.slice(0, 200) : null,
     story.title, story.content, metadata, now]
  );

  return json({
    story: {
      id, language, cefr_level, genre, length,
      title: story.title, content: story.content,
      vocabulary: story.vocabulary,
      created_at: now,
    },
  }, 201);
});

export async function onRequest(context) {
  if (context.request.method === 'POST') return onRequestPost(context);
  return err(405, 'Method not allowed');
}
