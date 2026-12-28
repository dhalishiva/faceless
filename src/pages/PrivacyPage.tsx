import { usePageMeta } from '@/shared/lib/page-meta';

export default function PrivacyPage() {
  usePageMeta('Privacy | StoryLoop', 'What StoryLoop keeps, and where.');
  return (
    <main className="prose">
      <h1>Privacy</h1>
      <p>StoryLoop has no accounts, no analytics and no advertising. Your stories, voices and videos are made in your browser and are never sent to us.</p>
      <h2>What stays on your device</h2>
      <ul>
        <li>Your draft, settings and light or dark choice, so they’re there when you come back.</li>
        <li>The voice model, so it downloads only once.</li>
      </ul>
      <p>To remove both, clear the site data for StoryLoop in your browser settings.</p>
      <h2>Who your browser contacts</h2>
      <ul>
        <li>Vercel hosts this site and, like any web host, sees your IP address and which files you request.</li>
        <li>Hugging Face hosts the voice model. Your browser downloads it from there the first time you make a voice.</li>
      </ul>
      <p>Neither receives the text of your story.</p>
      <h2>Questions</h2>
      <p>Write to <a href="mailto:hello@kriosity.in">hello@kriosity.in</a>.</p>
    </main>
  );
}
