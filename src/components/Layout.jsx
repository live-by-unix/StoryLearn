import { NavLink, Link, Outlet } from 'react-router-dom';
import { SignedIn, SignedOut, UserButton, SignInButton } from '@clerk/clerk-react';
import { useState } from 'react';

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    localStorage.setItem('storylearn-theme', next ? 'dark' : 'light');
  };
  return (
    <button className="icon-btn" onClick={toggle} aria-label="Toggle theme" title="Toggle theme">
      {dark ? '☀️' : '🌙'}
    </button>
  );
}

export default function Layout({ children, bare = false, wide = false }) {
  return (
    <div className="app">
      {!bare && (
        <header className="topnav">
          <div className="topnav-inner">
            <Link to="/" className="brand">
              <img src="/favicon.svg" alt="" />
              StoryLearn
            </Link>
            <SignedIn>
              <nav className="nav-links" aria-label="Main navigation">
                <NavLink to="/dashboard" end>Dashboard</NavLink>
                <NavLink to="/learn">Learn</NavLink>
                <NavLink to="/vocabulary">Vocabulary</NavLink>
                <NavLink to="/progress">Progress</NavLink>
                <NavLink to="/history">History</NavLink>
                <NavLink to="/settings">Settings</NavLink>
              </nav>
            </SignedIn>
            <SignedOut>
              <nav className="nav-links">
                <NavLink to="/" end>Home</NavLink>
              </nav>
            </SignedOut>
            <div className="nav-actions">
              <ThemeToggle />
              <SignedIn>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal">
                  <button className="btn btn-ghost btn-sm">Sign in</button>
                </SignInButton>
                <Link to="/sign-up" className="btn btn-primary btn-sm">Get started</Link>
              </SignedOut>
            </div>
          </div>
        </header>
      )}
      <main>
        {children ?? <Outlet />}
      </main>
      {!bare && (
        <footer className="footer">
          <div className="footer-inner">
            <span>
              © {new Date().getFullYear()} StoryLearn · Code <a href="https://github.com/live-by-unix/StoryLearn" target="_blank" rel="noreferrer">BSD-3-Clause</a> · Content CC0
            </span>
            <span>
              <a href="https://storylearn-now.pages.dev" target="_blank" rel="noreferrer">storylearn-now.pages.dev</a>
              {' · '}
              <a href="https://github.com/live-by-unix/StoryLearn" target="_blank" rel="noreferrer">GitHub</a>
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
