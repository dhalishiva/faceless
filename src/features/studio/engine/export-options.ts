import type { Background } from '@/config/backgrounds';
import type { Narration } from './protocol';
import type { Scene } from './scene';

export const FRAME_RATE = 30;

export const RESOLUTIONS = {
  '1080': { label: '1080p', detail: 'Best quality', width: 1080, height: 1920, bitrate: 7_000_000 },
  '720': { label: '720p', detail: 'Faster, smaller file', width: 720, height: 1280, bitrate: 3_500_000 },
} as const;
export type ResolutionId = keyof typeof RESOLUTIONS;

export class ExportError extends Error {
  constructor(
    readonly code: 'unsupported' | 'background' | 'encoding',
    detail: string,
  ) {
    super(detail);
    this.name = 'ExportError';
  }
}

export interface ExportOptions {
  scene: Scene;
  narration: Narration;
  background: Background;
  volume: number;
  resolution: ResolutionId;
  range: { start: number; end: number };
  part: { index: number; count: number };
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}

/** H.264 High and Baseline, level 4.0 and 4.2: a browser that has either can export. */
const H264_PROFILES = ['avc1.640028', 'avc1.64002a', 'avc1.42002a'];

export async function canExport(resolution: ResolutionId): Promise<boolean> {
  if (!('VideoEncoder' in window) || !('VideoDecoder' in window)) return false;
  const { width, height, bitrate } = RESOLUTIONS[resolution];
  for (const codec of H264_PROFILES) {
    try {
      const { supported } = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: FRAME_RATE });
      if (supported) return true;
    } catch {
      // An unknown profile string throws in some browsers. Try the next one.
    }
  }
  return false;
}
