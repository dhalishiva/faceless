import type { RefObject } from 'react';
import { formatDuration } from '@/shared/lib/format';
import { EXAMPLE_STORY, LIMITS, type Project } from '../project';

interface StoryPanelProps {
  project: Project;
  words: number;
  seconds: number;
  error: string | null;
  storyRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (patch: Partial<Project>) => void;
}

export function StoryPanel({ project, words, seconds, error, storyRef, onChange }: StoryPanelProps) {
  const empty = project.story.trim() === '' && project.headline.trim() === '';
  return (
    <section className="panel" aria-labelledby="story-title">
      <div className="panel-head">
        <h2 id="story-title">Story</h2>
        {empty ? (
          <button type="button" className="button button-quiet" onClick={() => onChange(EXAMPLE_STORY)}>
            Try an example
          </button>
        ) : (
          <button
            type="button"
            className="button button-quiet"
            onClick={() => onChange({ headline: '', story: '', community: '', author: '' })}
          >
            Clear
          </button>
        )}
      </div>

      <div className="field">
        <label htmlFor="headline">Headline</label>
        <input
          id="headline"
          type="text"
          autoComplete="off"
          maxLength={LIMITS.headline}
          value={project.headline}
          aria-describedby="headline-hint"
          onChange={(event) => onChange({ headline: event.currentTarget.value })}
        />
        <p id="headline-hint" className="hint">Read first and shown on the opening card.</p>
      </div>

      <div className="field">
        <label htmlFor="story">Narration</label>
        <textarea
          id="story"
          ref={storyRef}
          rows={11}
          maxLength={LIMITS.story}
          value={project.story}
          aria-invalid={error !== null}
          aria-describedby={error ? 'story-error story-count' : 'story-count'}
          onChange={(event) => onChange({ story: event.currentTarget.value })}
        />
        {error && <p id="story-error" className="field-error" role="alert">{error}</p>}
        <p id="story-count" className="hint">
          {words === 0
            ? 'Paste the text to read aloud. Leave a line between paragraphs for a pause.'
            : `${words.toLocaleString('en')} words, about ${formatDuration(seconds)} at this speed`}
        </p>
      </div>

      <div className="field-pair">
        <div className="field">
          <label htmlFor="community">Community <span className="optional">(optional)</span></label>
          <input
            id="community"
            type="text"
            autoComplete="off"
            placeholder="r/yourcommunity"
            maxLength={LIMITS.credit}
            value={project.community}
            onChange={(event) => onChange({ community: event.currentTarget.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="author">Story by <span className="optional">(optional)</span></label>
          <input
            id="author"
            type="text"
            autoComplete="off"
            placeholder="u/username"
            maxLength={LIMITS.credit}
            value={project.author}
            onChange={(event) => onChange({ author: event.currentTarget.value })}
          />
        </div>
      </div>
      <p className="hint">Use stories you wrote or have permission to use. Credit alone isn’t permission.</p>
    </section>
  );
}
