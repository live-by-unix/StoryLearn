import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { gradeColor, gradeLabel } from '../lib/config.js';
import { TriangleAlert } from 'lucide-react';

function BarChart({ points, height = 160 }) {
  // points: [{label, value}]
  const max = Math.max(100, ...points.map((p) => p.value));
  const w = 100;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height }} role="img" aria-label="Grades over time">
      {[0, 25, 50, 75, 100].map((g) => (
        <line key={g} x1="0" x2={w} y1={height - (g / max) * (height - 20) - 10} y2={height - (g / max) * (height - 20) - 10}
          stroke="var(--border)" strokeWidth="0.3" />
      ))}
      {points.map((p, i) => {
        const bw = points.length > 1 ? (w / points.length) * 0.6 : 20;
        const x = points.length > 1 ? (i / (points.length - 1)) * (w - bw) + bw / 2 - bw / 2 : w / 2 - bw / 2;
        const h = (p.value / max) * (height - 30);
        const y = height - 10 - h;
        return (
          <g key={i}>
            <rect x={x} y={y} width={bw} height={Math.max(h, 1)} rx="1.5" fill={gradeColor(p.value)}>
              <title>{p.label}: {p.value}/100</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}

export default function ProgressPage() {
  const [progress, setProgress] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getProgress(), api.getHistory()])
      .then(([p, h]) => { setProgress(p.progress); setHistory(h.stories || []); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const assessed = useMemo(
    () => history.filter((s) => s.latest_score != null).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    [history]
  );
  const gradePoints = assessed.map((s) => ({ label: s.title, value: Math.round(s.latest_score) }));

  if (loading) {
    return <div className="page"><div className="skeleton" style={{ height: 300 }} /></div>;
  }
  if (error) return <div className="page"><div className="alert alert-error">{error}</div></div>;

  const p = progress || {};
  const avg = p.average_score ? Math.round(p.average_score) : 0;

  return (
    <div className="page">
      <h1>Progress</h1>
      <p style={{ color: 'var(--text-soft)' }}>Your learning journey, computed from real assessment data.</p>

      <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat"><div className="stat-label">Stories completed</div><div className="stat-value">{p.total_stories ?? 0}</div></div>
        <div className="stat"><div className="stat-label">Average score</div><div className="stat-value">{avg || '—'}</div><div className="stat-sub">{avg ? gradeLabel(avg) : ''}</div></div>
        <div className="stat"><div className="stat-label">Vocabulary saved</div><div className="stat-value">{p.total_words_learned ?? 0}</div></div>
        <div className="stat"><div className="stat-label">Estimated writing level</div><div className="stat-value">{p.estimated_cefr ?? '—'}</div><div className="stat-sub">AI estimate</div></div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Grades over time</h3>
          {gradePoints.length === 0 ? (
            <p style={{ color: 'var(--text-soft)', fontSize: '0.9rem' }}>Complete a story summary to see your score trend.</p>
          ) : (
            <>
              <BarChart points={gradePoints} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-faint)' }}>
                <span>{assessed[0]?.title?.slice(0, 24)}</span>
                <span>{assessed[assessed.length - 1]?.title?.slice(0, 24)}</span>
              </div>
            </>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>CEFR development</h3>
          {p.estimated_cefr ? (
            <>
              <p style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary)', margin: '0.5rem 0' }}>{p.estimated_cefr}</p>
              <p style={{ color: 'var(--text-soft)', fontSize: '0.9rem', margin: 0 }}>
                Estimated from {p.total_stories} assessed submission{p.total_stories === 1 ? '' : 's'}.
                Your level is updated as more summaries are graded — it never jumps based on a single result.
              </p>
            </>
          ) : (
            <p style={{ color: 'var(--text-soft)', fontSize: '0.9rem' }}>
              Your estimated CEFR writing level appears after your first graded summary.
            </p>
          )}
          <p style={{ fontSize: '0.78rem', color: 'var(--text-faint)', marginTop: '1rem' }}>
            <TriangleAlert size={14} style={{ verticalAlign: '-2px', marginRight: '0.3rem' }} />
            This is an AI-based estimate for practice purposes — not an official CEFR certification.
          </p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Assessment history</h3>
        {assessed.length === 0 ? (
          <p style={{ color: 'var(--text-soft)', fontSize: '0.9rem' }}>No graded summaries yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Story</th><th>Date</th><th>Score</th><th>Est. level</th></tr>
            </thead>
            <tbody>
              {assessed.slice().reverse().map((s) => (
                <tr key={s.id}>
                  <td><a href={`/reader/${s.id}`}>{s.title}</a></td>
                  <td>{new Date(s.created_at).toLocaleDateString()}</td>
                  <td>
                    <span className="badge" style={{ background: `color-mix(in srgb, ${gradeColor(s.latest_score)} 15%, transparent)`, color: gradeColor(s.latest_score) }}>
                      {Math.round(s.latest_score)}
                    </span>
                  </td>
                  <td>{s.estimated_cefr ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
