import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api.js';
import { LANGUAGES, CEFR_LEVELS, GENRES, STORY_LENGTHS, languageName } from '../lib/config.js';
import { Sparkles } from 'lucide-react';

export default function LearnPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    language: 'en',
    cefr_level: 'A1',
    genre: 'Adventure',
    length: 'medium',
    topic: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  async function handleGenerate(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateStory({
        language: form.language,
        cefr_level: form.cefr_level,
        genre: form.genre,
        length: form.length,
        topic: form.topic.trim() || undefined,
      });
      navigate(`/reader/${res.story.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError('You have reached the story generation limit. Please try again later.');
      } else {
        setError(err.message || 'Story generation failed. Please try again.');
      }
      setLoading(false);
    }
  }

  return (
    <div className="page page-narrow">
      <h1>Generate a story</h1>
      <p style={{ color: 'var(--text-soft)' }}>
        Configure your reading material. Groq will write an original story in{' '}
        {languageName(form.language)} at CEFR level {form.cefr_level}.
      </p>

      <form onSubmit={handleGenerate}>
        <div className="card">
          <div className="field">
            <label htmlFor="language">Target language</label>
            <select id="language" value={form.language} onChange={set('language')}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>CEFR level</label>
            <div className="chip-row" role="radiogroup" aria-label="CEFR level">
              {CEFR_LEVELS.map((l) => (
                <button
                  type="button"
                  key={l.code}
                  className={`chip ${form.cefr_level === l.code ? 'active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, cefr_level: l.code }))}
                  title={l.description}
                >
                  {l.code}
                </button>
              ))}
            </div>
            <div className="hint">
              {CEFR_LEVELS.find((l) => l.code === form.cefr_level)?.description}
            </div>
          </div>

          <div className="field">
            <label>Genre</label>
            <div className="chip-row" role="radiogroup" aria-label="Genre">
              {GENRES.map((g) => (
                <button
                  type="button"
                  key={g}
                  className={`chip ${form.genre === g ? 'active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, genre: g }))}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Story length</label>
            <div className="chip-row" role="radiogroup" aria-label="Story length">
              {STORY_LENGTHS.map((l) => (
                <button
                  type="button"
                  key={l.code}
                  className={`chip ${form.length === l.code ? 'active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, length: l.code }))}
                >
                  {l.label} <span style={{ opacity: 0.7, fontSize: '0.78rem' }}>({l.words})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="topic">Topic <span style={{ color: 'var(--text-faint)', fontWeight: 400 }}>(optional)</span></label>
            <input
              id="topic"
              type="text"
              value={form.topic}
              onChange={set('topic')}
              placeholder="e.g. a lighthouse keeper who discovers a message in a bottle"
              maxLength={200}
            />
            <div className="hint">Leave blank for a surprise topic chosen by the AI.</div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? (
              <><span className="spinner" style={{ borderTopColor: '#fff' }} /> Generating story…</>
            ) : (
              <><Sparkles size={18} /> Generate story</>
            )}
          </button>
          {loading && (
            <p className="hint" style={{ textAlign: 'center', marginTop: '0.75rem' }}>
              Writing your story — this usually takes 10–30 seconds.
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
