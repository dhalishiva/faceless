import { usePageMeta } from '@/shared/lib/page-meta';
import { Studio } from '@/features/studio';

const QUESTIONS = [
  {
    question: 'Is it really free?',
    answer: 'Yes. There’s no account, no watermark and no limit on how many videos you make. Your own device does the work, so each video costs nothing to run.',
  },
  {
    question: 'Where does my story go?',
    answer: 'Nowhere. The voice, captions and video are all made in your browser. Your draft is saved on this device only.',
  },
  {
    question: 'How long does it take?',
    answer: 'It depends on your device and the length of the story. A laptop or desktop is much faster than a phone. Try a short story first.',
  },
  {
    question: 'Which browsers work?',
    answer: 'The latest Chrome, Edge or Safari. Firefox for Android can preview but can’t save MP4 video.',
  },
  {
    question: 'Can I post the videos on YouTube?',
    answer: 'The voice and backgrounds are free to use. The story is up to you: post stories you wrote, or ask the author first. YouTube can refuse to pay for reused content, even with credit.',
  },
] as const;

export default function HomePage() {
  usePageMeta('StoryLoop: free faceless story video maker', 'Turn a written story into a narrated vertical video with word-by-word captions. Free, no account, made in your browser.');
  return (
    <main>
      <div className="hero">
        <h1>Paste a story. Get a narrated video.</h1>
        <p>Pick a voice and a background, and download a captioned MP4 for Shorts, Reels or TikTok. Free, with no account.</p>
      </div>
      <Studio />
      <section className="questions" aria-labelledby="questions-title">
        <h2 id="questions-title">Good to know</h2>
        <dl>
          {QUESTIONS.map(({ question, answer }) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
