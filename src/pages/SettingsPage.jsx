import { useEffect, useState } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { LANGUAGES, CEFR_LEVELS } from '../lib/config.js';

export default function SettingsPage() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ default_language: 'en', default_cefr_level: 'A1' });
  const [narrationRate, setNarrationRate] = useState(() => Number(localStorage.getItem('storylearn-tts-rate') || '0.92'));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getSettings()
      .then((res) => setSettings(res.settings || {}))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.putSettings({
        default_language: settings.default_language,
        default_cefr_level: settings.default_cefr_level,
      });
      setSettings(res.settings);
      localStorage.setItem('storylearn-tts-rate', String(narrationRate));
      setMessage('Settings saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page page-narrow">
      <h1>Settings</h1>

      {loading ? (
        <div className="card"><div className="skeleton" style={{ height: 160 }} /></div>
      ) : (
        <form onSubmit={save}>
          <div className="card settings-section" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ marginTop: 0 }}>Profile</h3>
            <div className="form-row">
              <div className="field">
                <label>Display name</label>
                <input type="text" value={user?.fullName || ''} disabled />
                <div className="hint">Managed by your Clerk account.</div>
              </div>
              <div className="field">
                <label>Email</label>
                <input type="text" value={user?.primaryEmailAddress?.emailAddress || ''} disabled />
              </div>
            </div>
          </div>

          <div className="card settings-section" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ marginTop: 0 }}>Learning defaults</h3>
            <div className="form-row">
              <div className="field">
                <label htmlFor="def-lang">Default language</label>
                <select id="def-lang" value={settings.default_language}
                  onChange={(e) => setSettings((s) => ({ ...s, default_language: e.target.value }))}>
                  {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="def-cefr">Default CEFR level</label>
                <select id="def-cefr" value={settings.default_cefr_level}
                  onChange={(e) => setSettings((s) => ({ ...s, default_cefr_level: e.target.value }))}>
                  {CEFR_LEVELS.map((l) => <option key={l.code} value={l.code}>{l.code} — {l.name}</option>)}
                </select>
              </div>
            </div>
            <p className="hint" style={{ margin: 0 }}>Used to pre-fill the story generator.</p>
          </div>

          <div className="card settings-section" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ marginTop: 0 }}>Narration</h3>
            <div className="field">
              <label htmlFor="tts-rate">Reading speed: {narrationRate.toFixed(2)}×</label>
              <input id="tts-rate" type="range" min="0.5" max="1.5" step="0.05" value={narrationRate}
                onChange={(e) => setNarrationRate(Number(e.target.value))} />
              <div className="hint">Applied to story narration (browser text-to-speech).</div>
            </div>
          </div>

          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      )}

      <div className="card settings-section" style={{ marginTop: '1.5rem', borderColor: 'var(--danger)' }}>
        <h3 style={{ marginTop: 0 }}>Account</h3>
        <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem' }}>
          Sign out of your StoryLearn account on this device.
        </p>
        <button
          className="btn btn-danger"
          onClick={() => signOut(() => navigate('/'))}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
