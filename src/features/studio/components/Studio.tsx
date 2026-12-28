import { useEffect, useMemo, useRef, useState } from 'react';
import { getBackground } from '@/config/backgrounds';
import { getVoice } from '@/config/voices';
import { canExport as checkExport, type ResolutionId } from '../engine/export-options';
import type { NarrationRequest } from '../engine/protocol';
import { createScene } from '../engine/scene';
import { buildScript, cleanPastedText, countWords } from '../engine/text';
import { estimateTimeline, splitForShorts } from '../engine/timing';
import { requestKey, useNarration } from '../hooks/useNarration';
import { useProject } from '../hooks/useProject';
import { useVideoExport } from '../hooks/useVideoExport';
import { EXAMPLE_STORY, type Project } from '../project';
import { BackgroundPanel } from './BackgroundPanel';
import { CaptionPanel } from './CaptionPanel';
import { OutputPanel } from './OutputPanel';
import { PreviewPlayer } from './PreviewPlayer';
import { StoryPanel } from './StoryPanel';
import { ThumbnailButton } from './ThumbnailButton';
import { VoicePanel } from './VoicePanel';

function toRequest({ headline, story, voice }: Project): NarrationRequest {
  return { headline, story, voiceId: voice.id, speed: voice.speed, pitch: voice.pitch, pause: voice.pause };
}

export function Studio() {
  const { project, update } = useProject();
  const narration = useNarration();
  const video = useVideoExport();
  const storyRef = useRef<HTMLTextAreaElement>(null);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [split, setSplit] = useState(true);
  const [resolution, setResolution] = useState<ResolutionId>('1080');
  const [exportSupported, setExportSupported] = useState<boolean | null>(null);

  useEffect(() => {
    let current = true;
    checkExport('720').then(
      (supported) => current && setExportSupported(supported),
      () => current && setExportSupported(false),
    );
    return () => {
      current = false;
    };
  }, []);

  const { headline, story, community, author, captions, voice } = project;
  const script = useMemo(() => buildScript(headline, story), [headline, story]);
  const pace = voice.speed * getVoice(voice.id).pace;
  const estimate = useMemo(() => estimateTimeline(script, pace, voice.pause), [script, pace, voice.pause]);
  const background = getBackground(project.backgroundId);

  const key = requestKey(toRequest(project));
  const readyVoice = narration.voice?.key === key ? narration.voice : null;
  const voiceState = readyVoice ? 'ready' : narration.voice ? 'stale' : 'none';

  // With nothing written yet, the preview shows the example so the style is visible.
  const showExample = script.length === 0;
  const scene = useMemo(() => {
    const shownHeadline = showExample ? EXAMPLE_STORY.headline : cleanPastedText(headline).replace(/\s+/g, ' ').trim();
    const timeline =
      readyVoice?.narration.timeline ??
      (showExample ? estimateTimeline(buildScript(EXAMPLE_STORY.headline, EXAMPLE_STORY.story), pace, voice.pause) : estimate);
    return createScene({ headline: shownHeadline, community: community.trim(), author: author.trim(), captions, timeline });
  }, [showExample, headline, community, author, captions, readyVoice, estimate, pace, voice.pause]);

  const ranges = useMemo(() => splitForShorts(scene.timeline), [scene.timeline]);
  const exportKey = JSON.stringify([key, community, author, captions, project.backgroundId, voice.volume, split, resolution]);
  const busy = narration.state.status === 'working' || video.state.status === 'working';

  const generate = () => {
    if (script.length === 0) {
      setStoryError('Add some narration first.');
      storyRef.current?.focus();
      return;
    }
    void narration.generate(toRequest(project));
  };

  const createVideo = () => {
    if (!readyVoice) return;
    void video.start({
      scene,
      narration: readyVoice.narration,
      background,
      volume: voice.volume,
      resolution,
      ranges: split && ranges.length > 1 ? ranges : [{ start: 0, end: scene.timeline.duration }],
      key: exportKey,
    });
  };

  const playSample = () => {
    const { name } = getVoice(voice.id);
    void narration.playSample({
      ...toRequest(project),
      headline: '',
      story: `Hi, I’m ${name}. This is how your story will sound.`,
    });
  };

  return (
    <div className="studio">
      <div className="controls">
        <StoryPanel
          project={project}
          words={countWords(script)}
          seconds={readyVoice?.narration.timeline.duration ?? estimate.duration}
          error={storyError}
          storyRef={storyRef}
          onChange={(patch) => {
            setStoryError(null);
            update(patch);
          }}
        />
        <VoicePanel
          voice={voice}
          busy={busy}
          sampleUrl={narration.sampleUrl}
          onChange={(next) => update({ voice: next })}
          onSample={playSample}
        />
        <BackgroundPanel selectedId={background.id} onChange={(backgroundId) => update({ backgroundId })} />
        <CaptionPanel captions={captions} onChange={(next) => update({ captions: next })} />
      </div>
      <aside className="result" aria-label="Preview and download">
        <PreviewPlayer
          scene={scene}
          background={background}
          audioUrl={readyVoice?.audioUrl ?? null}
          volume={voice.volume}
        />
        <OutputPanel
          narration={narration.state}
          voiceState={voiceState}
          exportState={video.state}
          exportIsCurrent={video.state.status === 'done' && video.state.key === exportKey}
          canExport={exportSupported}
          parts={ranges.length}
          split={split}
          resolution={resolution}
          onSplit={setSplit}
          onResolution={setResolution}
          onGenerate={generate}
          onExport={createVideo}
          onCancel={() => {
            narration.cancel();
            video.cancel();
          }}
        />
        <ThumbnailButton scene={scene} background={background} hasHeadline={!showExample && scene.headline !== ''} />
      </aside>
    </div>
  );
}
