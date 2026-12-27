import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { LANGUAGES, languageName } from '../lib/config.js';
import { WholeWord, X } from 'lucide-react';

export default function VocabularyPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [lang, setLang] = useState('');

  const load = () => {
    setLoading(true);
    api.listVocabulary({ q: q || undefined, language: lang || undefined })
      .then((res) => setItems(res.vocabulary || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove(id) {
    try {
      await api.deleteVocabulary(id);
      setItems((xs) => xs.filter((x) => x.id !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  const filtered = useMemo(() => items, [items]);

  return (
    <div className="page">
      <h1>Vocabulary</h1>
      <p style={{ color: 'var(--text-soft)' }}>
        Words you saved while reading. {filtered.length} word{filtered.length === 1 ? '' : 's'} saved.
      </p>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="form-row">
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="vq">Search</label>
            <input id="vq" type="text" placeholder="Search words or definitions…" value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="vl">Language</label>
            <select id="vl" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="">All languages</option>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0, display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={load}>Search</button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="grid grid-2">{[0, 1, 2, 3].map((i) => <div className="skeleton" key={i} style={{ height: 90 }} />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon"><WholeWord size={42} /></div>
          <h3>No saved words yet</h3>
          <p>While reading a story, click highlighted vocabulary words and save the ones you want to review.</p>
          <a href="/learn" className="btn btn-primary">Generate a story</a>
        </div>
      ) : (
        <div className="grid grid-2">
          {filtered.map((v) => (
            <div className="card" key={v.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <strong style={{ fontSize: '1.1rem' }}>{v.word}</strong>{' '}
                  <span className="badge badge-neutral">{languageName(v.language)}</span>
                </div>
                <button className="icon-btn" onClick={() => remove(v.id)} aria-label={`Remove ${v.word}`} title="Remove"><X size={16} /></button>
              </div>
              {v.definition && <p style={{ color: 'var(--text-soft)', margin: '0.5rem 0 0.25rem', fontSize: '0.92rem' }}>{v.definition}</p>}
              {v.translation && <p style={{ color: 'var(--text-faint)', margin: 0, fontSize: '0.85rem', fontStyle: 'italic' }}>“{v.translation}”</p>}
              <p style={{ color: 'var(--text-faint)', fontSize: '0.78rem', margin: '0.6rem 0 0' }}>
                Added {new Date(v.created_at).toLocaleDateString()}
                {v.story_title && <> · from “{v.story_title}”</>}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
