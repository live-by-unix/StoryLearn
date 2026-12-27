import { Link } from 'react-router-dom';
import { Show } from '@clerk/react';
import { BookOpen, PenLine, Target, TrendingUp, WholeWord, AudioLines } from 'lucide-react';
import { LANGUAGES, CEFR_LEVELS, GENRES, GITHUB_URL, SITE_URL } from '../lib/config.js';

const FEATURES = [
  { icon: BookOpen, title: 'Original AI stories', text: 'Every story is generated fresh by Groq in your target language — never recycled textbook filler.' },
  { icon: PenLine, title: 'Summaries that count', text: 'Retell each story in writing. Your summary is graded against the actual story, not generic prompts.' },
  { icon: Target, title: 'CEFR-calibrated', text: 'Eighteen difficulty levels from A0- to C3+ shape vocabulary, grammar, and narrative complexity.' },
  { icon: TrendingUp, title: 'Progress that persists', text: 'Track grades, vocabulary growth, and an AI-estimated writing level across every story.' },
  { icon: WholeWord, title: 'Vocabulary that sticks', text: 'Tap any word while reading, save it with its definition, and review it later.' },
  { icon: AudioLines, title: 'Listen as you read', text: 'Built-in narration reads the story aloud using your browser’s text-to-speech.' },
];

const STEPS = [
  { title: 'Pick your language & level', text: 'Choose from 12 languages and 18 difficulty levels, from A0- Pre-Beginner to C3+ Virtuoso.' },
  { title: 'Choose a genre & length', text: 'Adventure, mystery, fantasy, comedy and more — in short, medium, or long formats.' },
  { title: 'Read the story', text: 'An original story appears, calibrated to your level. Look up words and listen along as you read.' },
  { title: 'Write your summary', text: 'Summarize the story in the language you’re learning. Your draft autosaves as you write.' },
  { title: 'Get detailed feedback', text: 'Receive a score out of 100 across six categories, corrections, and vocabulary suggestions.' },
  { title: 'Rewrite & improve', text: 'Revise your summary, compare attempts, and watch your estimated writing level grow.' },
];

export default function LandingPage() {
  return (
    <div>
      <section className="hero">
        <h1>Learn languages by reading &amp; writing real stories</h1>
        <p className="lede">
          StoryLearn generates original stories in your target language at your CEFR level,
          then grades the summaries you write — with detailed, category-by-category feedback.
        </p>
        <div className="hero-cta">
          <Show when="signed-in">
            <Link to="/dashboard" className="btn btn-primary btn-lg">Go to dashboard</Link>
          </Show>
          <Show when="signed-out">
            <Link to="/sign-up" className="btn btn-primary btn-lg">Start learning free</Link>
            <Link to="/sign-in" className="btn btn-ghost btn-lg">Sign in</Link>
          </Show>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <h2>How StoryLearn works</h2>
        <p className="section-sub">A complete read–write–feedback loop, powered by Groq.</p>
        <div className="page-narrow" style={{ margin: '0 auto' }}>
          <div className="steps">
            {STEPS.map((s) => (
              <div className="step" key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--bg-subtle)' }}>
        <h2>Everything you need to progress</h2>
        <p className="section-sub">Built for learners who want real practice, not flashcards.</p>
        <div className="grid grid-3" style={{ maxWidth: 'var(--maxw)', margin: '0 auto' }}>
          {FEATURES.map((f) => (
            <div className="card card-hover feature-card" key={f.title}>
              <div className="feature-icon" aria-hidden><f.icon size={22} /></div>
              <h3 style={{ fontSize: '1.05rem' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', margin: 0 }}>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>18 difficulty levels, A0- to C3+</h2>
        <p className="section-sub">An extended CEFR scale — from Pre-Beginner to Virtuoso.</p>
        <div className="grid grid-3" style={{ maxWidth: 'var(--maxw)', margin: '0 auto' }}>
          {CEFR_LEVELS.map((l) => (
            <div className="card" key={l.code}>
              <span className="badge">{l.code}</span>
              <h3 style={{ marginTop: '0.6rem', fontSize: '1.05rem' }}>{l.name}</h3>
              <p style={{ color: 'var(--text-soft)', fontSize: '0.9rem', margin: 0 }}>{l.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ background: 'var(--bg-subtle)' }}>
        <h2>Genres for every mood</h2>
        <p className="section-sub">{GENRES.length} genres to keep reading fresh.</p>
        <div className="chip-row" style={{ justifyContent: 'center' }}>
          {GENRES.map((g) => <span className="chip" key={g} style={{ cursor: 'default' }}>{g}</span>)}
        </div>
      </section>

      <section className="section">
        <h2>12 languages supported</h2>
        <p className="section-sub">More languages can be added easily — the catalog is data-driven.</p>
        <div className="lang-cloud">
          {LANGUAGES.map((l) => <span className="lang-pill" key={l.code}>{l.name} · {l.native}</span>)}
        </div>
      </section>

      <section className="section" style={{ textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: 640, margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.5rem' }}>Ready to read your first story?</h2>
          <p style={{ color: 'var(--text-soft)' }}>
            Free to start. Your progress, vocabulary, and writing history are saved to your account.
          </p>
          <Show when="signed-in">
            <Link to="/learn" className="btn btn-primary btn-lg">Generate a story</Link>
          </Show>
          <Show when="signed-out">
            <Link to="/sign-up" className="btn btn-primary btn-lg">Create free account</Link>
          </Show>
          <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-faint)' }}>
            Open source · <a href={GITHUB_URL} target="_blank" rel="noreferrer">github.com/live-by-unix/StoryLearn</a> · {SITE_URL}
          </p>
        </div>
      </section>
    </div>
  );
}
