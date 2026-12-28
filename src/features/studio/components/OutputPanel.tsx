import { MODEL_SIZE_LABEL } from '@/config/model';
import { formatMegabytes } from '@/shared/lib/format';
import { RESOLUTIONS, type ResolutionId } from '../engine/export-options';
import type { NarrationErrorCode, NarrationProgress } from '../engine/protocol';
import type { NarrationStatus } from '../hooks/useNarration';
import type { ExportState } from '../hooks/useVideoExport';

const VOICE_ERRORS: Record<NarrationErrorCode, string> = {
  network: 'The voice didn’t finish downloading. Check your connection, then try again.',
  integrity: 'The voice file arrived damaged. Try again to download a fresh copy.',
  empty: 'There’s nothing to read yet. Add some narration first.',
  memory: 'This device ran out of memory. Close other tabs, or try a shorter story.',
  unknown: 'The voice couldn’t be made. Try again, or use the latest Chrome or Edge.',
};
const EXPORT_ERRORS: Record<'unsupported' | 'background' | 'encoding', string> = {
  unsupported: 'This browser can’t create MP4 video at this quality. Try 720p, or use the latest Chrome, Edge or Safari.',
  background: 'The background clip didn’t load. Check your connection, then try again.',
  encoding: 'The video couldn’t be finished. Try 720p, or close other tabs and try again.',
};

interface OutputPanelProps {
  narration: NarrationStatus;
  voiceState: 'none' | 'stale' | 'ready';
  exportState: ExportState;
  exportIsCurrent: boolean;
  canExport: boolean | null;
  parts: number;
  split: boolean;
  resolution: ResolutionId;
  onSplit: (split: boolean) => void;
  onResolution: (resolution: ResolutionId) => void;
  onGenerate: () => void;
  onExport: () => void;
  onCancel: () => void;
}

function describeVoice(progress: NarrationProgress | null): { label: string; fraction: number | null } {
  if (!progress) return { label: 'Starting the voice', fraction: null };
  switch (progress.stage) {
    case 'download':
      return {
        label: `Downloading the voice, ${formatMegabytes(progress.loaded)} of ${formatMegabytes(progress.total)}`,
        fraction: progress.loaded / progress.total,
      };
    case 'prepare':
      return { label: 'Getting the voice ready', fraction: null };
    case 'speak':
      return { label: `Reading the story, ${Math.round((progress.done / progress.total) * 100)}%`, fraction: progress.done / progress.total };
  }
}

function Progress({ label, fraction, onCancel }: { label: string; fraction: number | null; onCancel: () => void }) {
  return (
    <div className="progress">
      <p id="progress-label">{label}</p>
      <progress aria-labelledby="progress-label" max={1} {...(fraction === null ? {} : { value: fraction })} />
      <button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button>
    </div>
  );
}

export function OutputPanel(props: OutputPanelProps) {
  const { narration, voiceState, exportState, exportIsCurrent, canExport, parts, split, resolution } = props;

  if (narration.status === 'working') {
    return (
      <section className="output" aria-label="Create">
        <Progress {...describeVoice(narration.progress)} onCancel={props.onCancel} />
        <p className="hint">Keep this tab open and in front.</p>
      </section>
    );
  }
  if (exportState.status === 'working') {
    const { part, parts: count, fraction } = exportState;
    const label = count > 1 ? `Making part ${part + 1} of ${count}` : 'Making your video';
    return (
      <section className="output" aria-label="Create">
        <Progress label={`${label}, ${Math.round(fraction * 100)}%`} fraction={(part + fraction) / count} onCancel={props.onCancel} />
        <p className="hint">Keep this tab open and in front.</p>
      </section>
    );
  }

  const ready = voiceState === 'ready';
  return (
    <section className="output" aria-label="Create">
      {narration.status === 'error' && <p className="notice notice-error" role="alert">{VOICE_ERRORS[narration.code]}</p>}
      {exportState.status === 'error' && <p className="notice notice-error" role="alert">{EXPORT_ERRORS[exportState.code]}</p>}
      {canExport === false && (
        <p className="notice" role="status">
          This browser can preview but can’t save MP4 video. Open StoryLoop in the latest Chrome, Edge or Safari to download.
        </p>
      )}

      {exportState.status === 'done' && exportIsCurrent && (
        <div className="downloads" role="status">
          <p>{exportState.files.length > 1 ? 'Your videos are ready.' : 'Your video is ready.'}</p>
          {exportState.files.map((file, i) => (
            <a key={file.url} className="button button-primary" href={file.url} download={file.name}>
              {exportState.files.length > 1 ? `Download part ${i + 1}` : 'Download video'} ({formatMegabytes(file.bytes)})
            </a>
          ))}
        </div>
      )}

      {ready && (
        <div className="export-options">
          <fieldset>
            <legend>Quality</legend>
            <div className="segmented">
              {(Object.keys(RESOLUTIONS) as ResolutionId[]).reverse().map((id) => (
                <label key={id}>
                  <input type="radio" name="resolution" value={id} checked={resolution === id} onChange={() => props.onResolution(id)} />
                  <span>{RESOLUTIONS[id].label}<small>{RESOLUTIONS[id].detail}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
          {parts > 1 && (
            <label className="check">
              <input type="checkbox" checked={split} onChange={(event) => props.onSplit(event.currentTarget.checked)} />
              <span>Split into {parts} parts, each short enough for YouTube Shorts</span>
            </label>
          )}
        </div>
      )}

      {ready ? (
        !(exportState.status === 'done' && exportIsCurrent) && (
          <button type="button" className="button button-primary button-large" disabled={canExport !== true} onClick={props.onExport}>
            Create video
          </button>
        )
      ) : (
        <>
          <button type="button" className="button button-primary button-large" onClick={props.onGenerate}>
            {voiceState === 'stale' ? 'Update voice' : 'Generate voice'}
          </button>
          <p className="hint">
            {voiceState === 'stale'
              ? 'The story or voice settings changed since the last voice.'
              : `The first time, your browser downloads the voice (${MODEL_SIZE_LABEL}) and keeps it.`}
          </p>
        </>
      )}
    </section>
  );
}
