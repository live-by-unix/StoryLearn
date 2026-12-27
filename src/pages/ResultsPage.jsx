import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api.js';
import { ASSESSMENT_CATEGORIES, gradeLabel, gradeColor } from '../lib/config.js';
import { ArrowLeft, PenLine, CheckCircle2, ArrowRight, CircleAlert } from 'lucide-react';
import ScoreRing from '../components/ScoreRing.jsx';

export default function ResultsPage() {
  const { summaryId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.getAssessment(summaryId)
      .then((res) => { if (!cancelled) setData(res); })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [summaryId]);

  if (loading) {
    return (
      <div className="page page-narrow">
        <div className="skeleton" style={{ height: 36, width: '50%', marginBottom: '1.5rem' }} />
        <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
          <div className="skeleton" style={{ height: 160 }} />
          <div className="skeleton" style={{ height: 160 }} />
        </div>
        {[0, 1, 2].map((i) => <div className="skeleton" key={i} style={{ height: 90, marginBottom: '0.9rem' }} />)}
      </div>
    );
  }

  if (error || !data?.assessment) {
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">{error || 'Assessment not found.'}</div>
        <Link to="/history" className="btn btn-ghost">Back to history</Link>
      </div>
    );
  }

  const a = data.assessment;
  const fb = a.feedback || {};
  const corrections = a.corrections || [];
  const cats = a.category_scores || {};
  const story = data.story;
  const prev = data.previous;

  return (
    <div className="page page-narrow">
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <Link to={`/reader/${a.story_id}`} className="btn btn-ghost btn-sm"><ArrowLeft size={15} /> Story</Link>
        <Link to={`/write/${a.story_id}`} className="btn btn-primary btn-sm"><PenLine size={15} /> Rewrite summary</Link>
        <Link to="/progress" className="btn btn-ghost btn-sm">View progress</Link>
      </div>

      <div className="results-head">
        <ScoreRing score={a.overall_score} size={140} />
        <div className="score-info">
          <h2 style={{ margin: 0 }}>{gradeLabel(a.overall_score)}</h2>
          <p style={{ color: 'var(--text-soft)', margin: '0.25rem 0 0' }}>
            {story ? <>Assessment for <strong>{story.title}</strong> · {story.language?.toUpperCase()} · CEFR {story.cefr_level}</> : 'Summary assessment'}
            {prev && (
              <span className="badge badge-neutral" style={{ marginLeft: '0.6rem' }}>
                Previous best: {prev.overall_score}/100
              </span>
            )}
          </p>
          <p style={{ color: 'var(--text-faint)', fontSize: '0.85rem', margin: '0.4rem 0 0' }}>
            Estimated writing level: <strong>{a.estimated_cefr ?? '—'}</strong> (AI estimate, not a certification) ·{' '}
            {new Date(a.created_at).toLocaleString()}
          </p>
        </div>
      </div>

      <h3>Score breakdown</h3>
      <div className="category-bars card" style={{ marginBottom: '2rem' }}>
        {ASSESSMENT_CATEGORIES.map((c) => {
          const score = cats[c.key] ?? 0;
          return (
            <div className="cat-bar" key={c.key}>
              <span>{c.label} <span style={{ color: 'var(--text-faint)', fontSize: '0.78rem' }}>({c.weight}%)</span></span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${score}%`, background: gradeColor(score) }} />
              </div>
              <span className="bar-score">{score}</span>
            </div>
          );
        })}
      </div>

      {fb.explanation && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0 }}>Assessment explanation</h3>
          <p style={{ color: 'var(--text-soft)', whiteSpace: 'pre-wrap', margin: 0 }}>{fb.explanation}</p>
        </div>
      )}

      <div className="grid grid-2" style={{ marginBottom: '1.25rem' }}>
        {fb.did_well?.length > 0 && (
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><CheckCircle2 size={20} /> What you did well</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)' }}>
              {fb.did_well.map((x, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{x}</li>)}
            </ul>
          </div>
        )}
        {fb.missed?.length > 0 && (
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><CircleAlert size={20} /> What you missed</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)' }}>
              {fb.missed.map((x, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{x}</li>)}
            </ul>
          </div>
        )}
      </div>

      {corrections.length > 0 && (
        <>
          <h3>Mistakes &amp; corrections</h3>
          {corrections.map((c, i) => (
            <div className="correction-item" key={i}>
              {c.category && <div className="corr-label">{c.category.replace(/_/g, ' ')}</div>}
              {c.original && <div className="corr-orig">“{c.original}”</div>}
              {c.corrected && <div className="corr-fixed" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><ArrowRight size={15} /> “{c.corrected}”</div>}
              {c.explanation && <div className="corr-explain">{c.explanation}</div>}
            </div>
          ))}
        </>
      )}

      {fb.vocabulary_alternatives?.length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0 }}>Better vocabulary</h3>
          <div className="vocab-suggest">
            {fb.vocabulary_alternatives.map((v, i) => (
              <span className="vs-item" key={i}>{typeof v === 'string' ? v : v.word || v.suggestion || JSON.stringify(v)}</span>
            ))}
          </div>
        </div>
      )}

      {fb.grammar_recommendations?.length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0 }}>Grammar recommendations</h3>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)' }}>
            {fb.grammar_recommendations.map((x, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{x}</li>)}
          </ul>
        </div>
      )}

      {fb.suggested_exercises?.length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0 }}>Suggested exercises</h3>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)' }}>
            {fb.suggested_exercises.map((x, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{x}</li>)}
          </ul>
        </div>
      )}

      {fb.next_steps?.length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem', borderColor: 'var(--primary)' }}>
          <h3 style={{ marginTop: 0 }}>Recommended next steps</h3>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-soft)' }}>
            {fb.next_steps.map((x, i) => <li key={i} style={{ marginBottom: '0.4rem' }}>{x}</li>)}
          </ul>
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <Link to={`/write/${a.story_id}`} className="btn btn-primary btn-lg">Rewrite and resubmit</Link>
      </div>
    </div>
  );
}
