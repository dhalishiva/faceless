import { useCallback, useEffect, useRef, useState } from 'react';
import type { Background } from '@/config/backgrounds';
import { withWakeLock } from '@/shared/lib/wake-lock';
import { canExport, ExportError, type ResolutionId } from '../engine/export-options';
import { videoFileName } from '../engine/file-name';
import type { Narration } from '../engine/protocol';
import type { Scene } from '../engine/scene';

export interface ExportedPart {
  url: string;
  name: string;
  bytes: number;
}

export type ExportState =
  | { status: 'idle' }
  | { status: 'working'; part: number; parts: number; fraction: number }
  | { status: 'done'; files: ExportedPart[]; key: string }
  | { status: 'error'; code: ExportError['code'] };

export interface ExportRequest {
  scene: Scene;
  narration: Narration;
  background: Background;
  volume: number;
  resolution: ResolutionId;
  ranges: { start: number; end: number }[];
  key: string;
}

export function useVideoExport() {
  const [state, setState] = useState<ExportState>({ status: 'idle' });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  const files = state.status === 'done' ? state.files : null;
  useEffect(() => () => files?.forEach((file) => URL.revokeObjectURL(file.url)), [files]);

  const start = useCallback(async ({ ranges, key, ...request }: ExportRequest) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const parts = ranges.length;
    setState({ status: 'working', part: 0, parts, fraction: 0 });
    const done: ExportedPart[] = [];
    try {
      if (!(await canExport(request.resolution))) throw new ExportError('unsupported', 'No H.264 encoder');
      // Loaded on first use: most of the page never needs the video code.
      const { exportVideo } = await import('../engine/export-video');
      await withWakeLock(async () => {
        for (const [index, range] of ranges.entries()) {
          const blob = await exportVideo({
            ...request,
            range,
            part: { index, count: parts },
            signal: current.signal,
            onProgress: (fraction) => setState({ status: 'working', part: index, parts, fraction }),
          });
          done.push({
            url: URL.createObjectURL(blob),
            name: videoFileName(request.scene.headline, { index, count: parts }),
            bytes: blob.size,
          });
        }
      });
      setState({ status: 'done', files: done, key });
    } catch (error) {
      done.forEach((file) => URL.revokeObjectURL(file.url));
      if (error instanceof DOMException && error.name === 'AbortError') setState({ status: 'idle' });
      else {
        console.error('Video export failed', error);
        setState({ status: 'error', code: error instanceof ExportError ? error.code : 'encoding' });
      }
    }
  }, []);
  const cancel = useCallback(() => controller.current?.abort(), []);
  return { state, start, cancel };
}
