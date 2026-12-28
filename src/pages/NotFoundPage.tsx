import { Link } from 'react-router';
import { usePageMeta } from '@/shared/lib/page-meta';

export default function NotFoundPage() {
  usePageMeta('Page not found | StoryLoop');
  return (
    <main className="message-page">
      <h1>This page doesn’t exist</h1>
      <p>The link may be old or mistyped.</p>
      <Link to="/" className="button button-primary">Make a video</Link>
    </main>
  );
}
