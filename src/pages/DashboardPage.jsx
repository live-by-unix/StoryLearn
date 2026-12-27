import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { api } from '../lib/api.js';
import { languageName, gradeLabel } from '../lib/config.js';
import ScoreRing from '../components/ScoreRing.jsx';

export default function DashboardPage() {
  const { user } = useUser();
  const [progress, setProgress] = useState(null);
  const [settings, setSettings] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getProgress(), api.getSettings(), api.getHistory()])
      .then(([p, s, h]) => {
        if (cancelled) return;
        setProgress(p.progress);
        setSettings(s.settings);
        setHistory(h.stories || []);
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const firstName = user?.firstName || user?.username || 'there';

  return (
    <div className="page">
      <h1>Welcome back, {firstName} 👋</h1>
      <p style={{ color: 'var(--text-soft)' }}>
        Keep the streak going — read a story, write a summary, and level up your writing.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="stat-grid">
          {[0, 1, 2, 3, 4].map((i) => <div className="skeleton" key={i} style={{ height: 110 }} />)}
        </div>
      ) : (
        <>
          <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat">
              <div className="stat-label">Stories completed</div>
              <div className="stat-value">{progress?.total_stories ?? 0}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Average grade</div>
              <div className="stat-value">{progress?.average_score ? Math.round(progress.average_score) : '—'}</div>
              <div className="stat-sub">{progress?.average_score ? gradeLabel(progress.average_score) : 'No assessments yet'}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Words learned</div>
              <div className="stat-value">{progress?.total_words_learned ?? 0}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Est. writing level</div>
              <div className="stat-value">{progress?.estimated_cefr ?? '—'}</div>
              <div className="stat-sub">AI estimate, not a certification</div>
            </div>
            <div className="stat">
              <div className="stat-label">Learning language</div>
              <div className="stat-value" style={{ fontSize: '1.3rem', paddingTop: '0.3rem' }}>
                {languageName(settings?.default_language || 'en')}
              </div>
              <div className="stat-sub">Level {settings?.default_cefr_level || 'A1'}</div>
            </div>
          </div>

          <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Quick start</h3>
              <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem' }}>
                Generate a new story in {languageName(settings?.default_language || 'en')} at level{' '}
                {settings?.default_cefr_level || 'A1'}.
              </p>
              <Link to="/learn" className="btn btn-primary">New story</Link>
            </div>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Recent activity</h3>
              {history.length === 0 ? (
                <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', margin: 0 }}>
                  No stories yet. Your reading and writing history will appear here.
                </p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-soft)', fontSize: '0.92rem' }}>
                  {history.slice(0, 4).map((s) => (
                    <li key={s.id} style={{ marginBottom: '0.35rem' }}>
                      <Link to={`/reader/${s.id}`}>{s.title}</Link>
                      <span style={{ color: 'var(--text-faint)' }}> · {s.language?.toUpperCase()} · {s.cefr_level} · {new Date(s.created_at).toLocaleDateString()}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div style={{ marginTop: '0.9rem' }}>
                <Link to="/history" className="btn btn-ghost btn-sm">View all history</Link>
              </div>
            </div>
          </div>

          {(progress?.average_score > 0 || progress?.estimated_cefr) && (
            <div className="card" style={{ display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <ScoreRing score={progress.average_score || 0} />
              <div>
                <h3 style={{ marginTop: 0 }}>Your writing snapshot</h3>
                <p style={{ color: 'var(--text-soft)', margin: 0, maxWidth: 480 }}>
                  Based on {progress.total_stories} completed story{progress.total_stories === 1 ? '' : 's'},
                  your average summary score is {Math.round(progress.average_score || 0)}/100 and your
                  estimated writing level is <strong>{progress.estimated_cefr ?? 'not enough data'}</strong>.
                  This is an AI-based estimate, not an official CEFR certification.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
