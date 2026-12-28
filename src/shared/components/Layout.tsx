import { Suspense, useSyncExternalStore } from 'react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { ThemeToggle } from './ThemeToggle';

function subscribe(notify: () => void) {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => {
    window.removeEventListener('online', notify);
    window.removeEventListener('offline', notify);
  };
}

export function Layout() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <Link to="/" className="wordmark">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M25 11.5A10 10 0 1 0 26 16" />
            <path d="M26.5 5.5v6.5H20" />
          </svg>
          StoryLoop
        </Link>
        <div className="header-end">
          <a href="https://kriosity.in" rel="noopener">by Kriosity</a>
          <ThemeToggle />
        </div>
      </header>
      {!online && (
        <p className="offline-bar" role="status">
          You’re offline. You can keep writing, but new voices and clips need a connection.
        </p>
      )}
      <div id="main" tabIndex={-1}>
        <Suspense fallback={<p className="message-page" role="status">Loading…</p>}>
          <Outlet />
        </Suspense>
      </div>
      <footer className="site-footer">
        <p>Free and open source. Everything is made on your device.</p>
        <nav aria-label="Footer">
          <Link to="/privacy">Privacy</Link>
          <Link to="/licences">Licences</Link>
          <a href="https://github.com/dhalishiva/faceless" rel="noopener">Source code</a>
        </nav>
      </footer>
      <ScrollRestoration />
    </>
  );
}
