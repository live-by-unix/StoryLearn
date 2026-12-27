import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { languageName, gradeColor, gradeLabel } from '../lib/config.js';
import { BookOpen } from 'lucide-react';

export default function HistoryPage() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getHistory()
      .then((res) => setStories(res.stories || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page">
        {[0, 1, 2].map((i) => <div className="skeleton" key={i} style={{ height: 90, marginBottom: '0.75rem' }} />)}
      </div>
    );
  }

  return (
    <div className="page">
      <h1>History</h1>
      <p style={{ color: 'var(--text-soft)' }}>Every story you've read and every summary you've submitted.</p>

      {error && <div className="alert alert-error">{error}</div>}

      {!error && stories.length === 0 && (
        <div className="card empty-state">
          <div className="empty-icon"><BookOpen size={42} /></div>
          <h3>No stories yet</h3>
          <p>Generate your first story to start your learning history.</p>
          <Link to="/learn" className="btn btn-primary">Generate a story</Link>
        </div>
      )}

      {stories.map((s) => (
        <div className="list-row" key={s.id}>
          <div className="grow">
            <div style={{ fontWeight: 700 }}>{s.title}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-faint)' }}>
              {languageName(s.language)} · CEFR {s.cefr_level} · {s.genre} · {s.length} ·{' '}
              {new Date(s.created_at).toLocaleDateString()}
            </div>
            {s.summary_count > 0 && (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-soft)', marginTop: '0.2rem' }}>
                {s.summary_count} summar{s.summary_count === 1 ? 'y' : 'ies'} · best score{' '}
                <strong style={{ color: gradeColor(s.latest_score ?? 0) }}>
                  {s.latest_score != null ? `${Math.round(s.latest_score)}/100` : '—'}
                </strong>
                {s.estimated_cefr && <> · est. {s.estimated_cefr}</>}
              </div>
            )}
          </div>
          <Link to={`/reader/${s.id}`} className="btn btn-ghost btn-sm">Read</Link>
          <Link to={`/write/${s.id}`} className="btn btn-soft btn-sm">Write summary</Link>
          {s.latest_summary_id && (
            <Link to={`/results/${s.latest_summary_id}`} className="btn btn-primary btn-sm">Results</Link>
          )}
        </div>
      ))}
    </div>
  );
}
