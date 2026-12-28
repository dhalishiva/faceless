import { useEffect } from 'react';
import { useRouteError } from 'react-router';

export function RouteError() {
  const error = useRouteError();
  useEffect(() => console.error('Page failed to load', error), [error]);
  return (
    <main className="message-page" role="alert">
      <h1>This page didn’t load</h1>
      <p>Your story is saved in this browser. Check your connection, then reload.</p>
      <button type="button" className="button button-primary" onClick={() => window.location.reload()}>
        Reload the page
      </button>
    </main>
  );
}
