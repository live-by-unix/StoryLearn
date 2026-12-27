import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api.js';
import { languageName } from '../lib/config.js';
import { ArrowLeft } from 'lucide-react';

const draftKey = (id) => `storylearn-draft-${id}`;

export default function WritePage() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState(null);
  const [content, setContent] = useState('');
  const [draftRestored, setDraftRestored] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api.getStory(storyId)
      .then((res) => { if (!cancelled) setStory(res.story); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [storyId]);

  // Restore draft on mount.
  useEffect(() => {
    const draft = localStorage.getItem(draftKey(storyId));
    if (draft) {
      setContent(draft);
      setDraftRestored(true);
    }
  }, [storyId]);

  // Debounced autosave.
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (content.trim()) {
        localStorage.setItem(draftKey(storyId), content);
        setSavedAt(new Date());
      }
    }, 600);
    return () => clearTimeout(saveTimer.current);
  }, [content, storyId]);

  const stats = useMemo(() => {
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;
    return { words, chars: content.length };
  }, [content]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    const trimmed = content.trim();
    if (trimmed.length < 20) {
      setError('Please write a summary of at least a few sentences before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const sub = await api.submitSummary(storyId, trimmed);
      localStorage.removeItem(draftKey(storyId));
      const graded = await api.gradeSummary(sub.summary.id);
      navigate(`/results/${graded.assessment.summary_id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError('You have reached the grading limit for this hour. Please try again later.');
      } else {
        setError(err.message || 'Submission failed. Please try again.');
      }
      setSubmitting(false);
    }
  }

  if (!story) {
    return (
      <div className="writer-wrap" style={{ padding: '2rem 1.25rem' }}>
        {error ? <div className="alert alert-error">{error}</div> : <div className="loading-center"><span className="spinner" /><p>Loading story…</p></div>}
      </div>
    );
  }

  return (
    <div className="writer-wrap" style={{ padding: '0 1.25rem 4rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <Link to={`/reader/${story.id}`} className="btn btn-ghost btn-sm"><ArrowLeft size={15} /> Back to story</Link>
      </div>

      <h1 style={{ fontFamily: 'var(--font-serif)' }}>Summarize: {story.title}</h1>
      <div className="story-meta" style={{ marginBottom: '1.5rem' }}>
        <span className="badge">{languageName(story.language)}</span>
        <span className="badge badge-neutral">CEFR {story.cefr_level}</span>
        <span className="badge badge-neutral">{story.genre}</span>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Instructions</h3>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)', fontSize: '0.92rem' }}>
          <li>Write your summary in <strong>{languageName(story.language)}</strong>.</li>
          <li>Cover the main characters, what happens, and how the story ends.</li>
          <li>Use complete sentences and vocabulary appropriate for CEFR {story.cefr_level}.</li>
          <li>Your writing will be graded on comprehension, grammar, vocabulary, structure, completeness, and level-appropriateness.</li>
        </ul>
      </div>

      <form onSubmit={handleSubmit}>
        <textarea
          className="writer-area"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Write your summary of “${story.title}” here…`}
          aria-label="Summary text"
          autoFocus
        />
        <div className="writer-meta">
          <span>{stats.words} words · {stats.chars} characters</span>
          <span className="draft-saved">
            {savedAt ? `Draft saved ${savedAt.toLocaleTimeString()}` : draftRestored ? 'Draft restored' : 'Drafts autosave locally'}
          </span>
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || stats.words < 3}>
            {submitting ? (
              <><span className="spinner" style={{ borderTopColor: '#fff' }} /> Grading your summary…</>
            ) : (
              'Submit for assessment'
            )}
          </button>
          <Link to={`/reader/${story.id}`} className="btn btn-ghost btn-lg">Cancel</Link>
        </div>
        {submitting && (
          <p className="hint" style={{ marginTop: '0.75rem', color: 'var(--text-soft)', fontSize: '0.85rem' }}>
            The AI is reading your summary against the story. This takes 10–30 seconds.
          </p>
        )}
      </form>
    </div>
  );
}
