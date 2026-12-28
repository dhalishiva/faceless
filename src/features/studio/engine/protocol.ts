import type { Timeline } from './timing';

export interface NarrationRequest {
  headline: string;
  story: string;
  voiceId: string;
  speed: number;
  /** Semitones. */
  pitch: number;
  /** Seconds between paragraphs. */
  pause: number;
}

export interface Narration {
  audio: Float32Array<ArrayBuffer>;
  sampleRate: number;
  timeline: Timeline;
}

export type NarrationProgress =
  | { stage: 'download'; loaded: number; total: number }
  | { stage: 'prepare' }
  | { stage: 'speak'; done: number; total: number };

export type NarrationErrorCode = 'network' | 'integrity' | 'empty' | 'memory' | 'unknown';

export type WorkerRequest = { type: 'generate'; id: number; request: NarrationRequest } | { type: 'cancel' };

export type WorkerResponse =
  | { type: 'progress'; id: number; progress: NarrationProgress }
  | { type: 'done'; id: number; narration: Narration }
  | { type: 'cancelled'; id: number }
  | { type: 'error'; id: number; code: NarrationErrorCode; detail: string };
