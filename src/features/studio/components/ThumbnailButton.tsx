import { useState } from 'react';
import type { Background } from '@/config/backgrounds';
import { saveBlob } from '@/shared/lib/save-blob';
import { thumbnailFileName } from '../engine/file-name';
import type { Scene } from '../engine/scene';
import { renderThumbnail } from '../engine/thumbnail';

interface ThumbnailButtonProps {
  scene: Scene;
  background: Background;
  hasHeadline: boolean;
}

export function ThumbnailButton({ scene, background, hasHeadline }: ThumbnailButtonProps) {
  const [status, setStatus] = useState<'idle' | 'working' | 'error'>('idle');

  const download = async () => {
    setStatus('working');
    try {
      saveBlob(await renderThumbnail(scene, background), thumbnailFileName(scene.headline));
      setStatus('idle');
    } catch (error) {
      console.error('Thumbnail failed', error);
      setStatus('error');
    }
  };

  return (
    <div className="thumbnail">
      <button
        type="button"
        className="button button-secondary"
        disabled={!hasHeadline || status === 'working'}
        aria-describedby={hasHeadline ? undefined : 'thumbnail-hint'}
        onClick={() => void download()}
      >
        {status === 'working' ? 'Preparing thumbnail' : 'Download thumbnail'}
      </button>
      {!hasHeadline && <p id="thumbnail-hint" className="hint">Add a headline to make a thumbnail.</p>}
      {status === 'error' && (
        <p className="field-error" role="alert">The thumbnail couldn’t be made. Check your connection, then try again.</p>
      )}
    </div>
  );
}
