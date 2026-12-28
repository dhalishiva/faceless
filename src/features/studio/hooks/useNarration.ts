import { useCallback, useEffect, useRef, useState } from 'react';
import { withWakeLock } from '@/shared/lib/wake-lock';
import { toWav } from '../engine/audio';
import { NarrationError, Narrator } from '../engine/narrator';
import type { Narration, NarrationErrorCode, NarrationProgress, NarrationRequest } from '../engine/protocol';

export interface ReadyVoice {
  narration: Narration;
  audioUrl: string;
  /** Identifies the inputs used, to tell when the voice is out of date. */
  key: string;
}

export type NarrationStatus =
  | { status: 'idle' }
  | { status: 'working'; progress: NarrationProgress | null }
  | { status: 'error'; code: NarrationErrorCode };

export function requestKey(request: NarrationRequest): string {
  return JSON.stringify([
    request.headline.trim(), request.story.trim(), request.voiceId, request.speed, request.pitch, request.pause,
  ]);
}

export interface NarrationStore {
  state: NarrationStatus;
  voice: ReadyVoice | null;
  sampleUrl: string | null;
  generate: (request: NarrationRequest) => Promise<void>;
  playSample: (request: NarrationRequest) => Promise<void>;
  cancel: () => void;
}

export function useNarration(): NarrationStore {
  const narrator = useRef<Narrator | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [state, setState] = useState<NarrationStatus>({ status: 'idle' });
  const [voice, setVoice] = useState<ReadyVoice | null>(null);
  const [sampleUrl, setSampleUrl] = useState<string | null>(null);

  useEffect(
    () => () => {
      controller.current?.abort();
      narrator.current?.dispose();
      narrator.current = null;
    },
    [],
  );
  const voiceUrl = voice?.audioUrl;
  useEffect(() => () => void (voiceUrl && URL.revokeObjectURL(voiceUrl)), [voiceUrl]);
  useEffect(() => () => void (sampleUrl && URL.revokeObjectURL(sampleUrl)), [sampleUrl]);

  const run = useCallback(async (request: NarrationRequest): Promise<Narration | null> => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    narrator.current ??= new Narrator();
    const engine = narrator.current;
    setState({ status: 'working', progress: null });
    try {
      const narration = await withWakeLock(() =>
        engine.generate(request, (progress) => setState({ status: 'working', progress }), current.signal),
      );
      setState({ status: 'idle' });
      return narration;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') setState({ status: 'idle' });
      else {
        console.error('Voice generation failed', error);
        setState({ status: 'error', code: error instanceof NarrationError ? error.code : 'unknown' });
      }
      return null;
    }
  }, []);

  const generate = useCallback(
    async (request: NarrationRequest) => {
      const narration = await run(request);
      if (!narration) return;
      const audioUrl = URL.createObjectURL(toWav(narration.audio, narration.sampleRate));
      setVoice({ narration, audioUrl, key: requestKey(request) });
    },
    [run],
  );
  const playSample = useCallback(
    async (request: NarrationRequest) => {
      const narration = await run(request);
      if (narration) setSampleUrl(URL.createObjectURL(toWav(narration.audio, narration.sampleRate)));
    },
    [run],
  );
  const cancel = useCallback(() => controller.current?.abort(), []);

  return { state, voice, sampleUrl, generate, playSample, cancel };
}
