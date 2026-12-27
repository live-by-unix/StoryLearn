import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api.js';
import { languageName, lengthLabel } from '../lib/config.js';
import { ArrowLeft, Pause, Play, PenLine, Lightbulb, Check, Plus } from 'lucide-react';

const TTS_LANG = {
  en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT',
  pt: 'pt-PT', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', nl: 'nl-NL',
  ru: 'ru-RU', ar: 'ar-SA',
};

function normalizeWord(w) {
  return w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

export default function ReaderPage() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [popover, setPopover] = useState(null); // {word, x, y, entry}
  const [savedWords, setSavedWords] = useState(() => new Set());
  const [speaking, setSpeaking] = useState(false);
  const bodyRef = useRef(null);
  const popRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api.getStory(storyId)
      .then((res) => { if (!cancelled) setStory(res.story); })
      .catch((e) => !cancelled && setError(e instanceof ApiError && e.status === 404 ? 'Story not found.' : e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [storyId]);

  // Load saved vocabulary for this story so words show as saved.
  useEffect(() => {
    if (!story) return;
    api.listVocabulary({ language: story.language })
      .then((res) => {
        const s = new Set((res.vocabulary || []).filter((v) => v.source_story_id === story.id).map((v) => normalizeWord(v.word)));
        setSavedWords(s);
      })
      .catch(() => {});
  }, [story]);

  const vocabMap = useMemo(() => {
    const map = new Map();
    for (const v of story?.reference_metadata?.vocabulary || []) {
      map.set(normalizeWord(v.word), v);
    }
    return map;
  }, [story]);

  // Reading progress from scroll position.
  useEffect(() => {
    function onScroll() {
      const el = bodyRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight * 0.4;
      const scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.4, 0), total);
      setProgress(total > 0 ? Math.round((scrolled / total) * 100) : 0);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [story]);

  // Close popover on outside click / Escape.
  useEffect(() => {
    function onDown(e) {
      if (popRef.current && !popRef.current.contains(e.target)) setPopover(null);
    }
    function onKey(e) { if (e.key === 'Escape') setPopover(null); }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const speak = useCallback((text) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = TTS_LANG[story?.language] || 'en-US';
    utter.rate = Number(localStorage.getItem('storylearn-tts-rate') || '0.92');
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(utter);
  }, [story]);

  useEffect(() => () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); }, []);

  function handleWordClick(e, raw) {
    const norm = normalizeWord(raw);
    const entry = vocabMap.get(norm);
    if (!entry) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPopover({
      word: entry.word,
      x: Math.min(rect.left + window.scrollX, window.scrollX + window.innerWidth - 320),
      y: rect.bottom + window.scrollY + 6,
      entry,
    });
  }

  async function saveWord(entry) {
    try {
      await api.saveVocabulary({
        word: entry.word,
        definition: entry.definition,
        translation: entry.translation || null,
        language: story.language,
        source_story_id: story.id,
      });
      setSavedWords((s) => new Set(s).add(normalizeWord(entry.word)));
      setPopover(null);
    } catch {
      // surfaced via alert-less failure; user can retry
    }
  }

  function renderContent() {
    if (!story) return null;
    const paragraphs = story.content.split(/\n+/).filter((p) => p.trim());
    return paragraphs.map((para, pi) => {
      // Split keeping whitespace/punctuation tokens.
      const tokens = para.split(/(\s+)/);
      return (
        <p className="para" key={pi}>
          {tokens.map((tok, ti) => {
            if (/^\s+$/.test(tok) || tok === '') return tok;
            const norm = normalizeWord(tok);
            if (vocabMap.has(norm)) {
              const saved = savedWords.has(norm);
              return (
                <span
                  key={ti}
                  className={`word ${saved ? 'saved' : ''}`}
                  onClick={(e) => handleWordClick(e, tok)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleWordClick(e, tok); }}
                  title={vocabMap.get(norm).definition}
                >
                  {tok}
                </span>
              );
            }
            return <span key={ti}>{tok}</span>;
          })}
        </p>
      );
    });
  }

  if (loading) {
    return (
      <div className="reader-layout" style={{ padding: '2rem 1.25rem' }}>
        <div className="skeleton" style={{ height: 40, width: '60%', marginBottom: '1rem' }} />
        <div className="skeleton" style={{ height: 20, width: '40%', marginBottom: '2rem' }} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="skeleton" key={i} style={{ height: 18, width: `${85 - (i % 3) * 12}%`, marginBottom: '0.8rem' }} />
        ))}
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">{error || 'Story not found.'}</div>
        <Link to="/history" className="btn btn-ghost">Back to history</Link>
      </div>
    );
  }

  return (
    <div className="reader-layout" style={{ padding: '0 1.25rem 4rem' }}>
      <div className="reader-toolbar">
        <Link to="/history" className="btn btn-ghost btn-sm"><ArrowLeft size={15} /> Back</Link>
        <span className="badge">{languageName(story.language)}</span>
        <span className="badge badge-neutral">{story.cefr_level}</span>
        <span className="badge badge-neutral">{story.genre}</span>
        <div className="progress-track" title={`${progress}% read`}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-faint)', minWidth: 38 }}>{progress}%</span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => speak(story.content)}
          disabled={speaking}
          title="Read story aloud"
        >
          {speaking ? <><Pause size={15} /> Stop</> : <><Play size={15} /> Listen</>}
        </button>
      </div>

      <h1 className="story-title">{story.title}</h1>
      <div className="story-meta">
        <span>{languageName(story.language)} · CEFR {story.cefr_level}</span>
        <span>·</span>
        <span>{story.genre}</span>
        <span>·</span>
        <span>{lengthLabel(story.length)}</span>
        <span>·</span>
        <span>{new Date(story.created_at).toLocaleDateString()}</span>
      </div>

      <div className="story-body" ref={bodyRef}>
        {renderContent()}
      </div>

      <div style={{ marginTop: '2.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-lg" onClick={() => navigate(`/write/${story.id}`)}>
          <PenLine size={18} /> Write your summary
        </button>
        <Link to="/learn" className="btn btn-ghost btn-lg">New story</Link>
      </div>

      <p style={{ marginTop: '2rem', fontSize: '0.85rem', color: 'var(--text-faint)' }}>
        <Lightbulb size={15} style={{ verticalAlign: '-2px', marginRight: '0.35rem' }} />
        Highlighted words are key vocabulary for this story — click any to see the definition.
      </p>

      {popover && (
        <div
          ref={popRef}
          className="word-popover"
          style={{ position: 'absolute', left: popover.x, top: popover.y }}
          role="dialog"
          aria-label={`Definition of ${popover.word}`}
        >
          <div className="wp-word">{popover.word}</div>
          <p className="wp-def">{popover.entry.definition}</p>
          {popover.entry.translation && (
            <p className="wp-def" style={{ fontStyle: 'italic' }}>“{popover.entry.translation}”</p>
          )}
          <div className="wp-actions">
            <button className="btn btn-primary btn-sm" onClick={() => saveWord(popover.entry)}>
              {savedWords.has(normalizeWord(popover.word))
                ? <><Check size={14} /> Saved</>
                : <><Plus size={14} /> Save word</>}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setPopover(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
