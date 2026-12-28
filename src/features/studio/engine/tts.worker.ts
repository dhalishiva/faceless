/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm';
import ortMjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import ortWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { MODEL_MAX_TOKENS, MODEL_SAMPLE_RATE } from '@/config/model';
import { getVoice, type Voice } from '@/config/voices';
import { alignWords } from './align';
import { normaliseLoudness, shiftPitch, speechBounds } from './audio';
import { loadModel, ModelDownloadError } from './model-store';
import { toPhonemes, toTokenIds } from './phonemes';
import type {
  Narration,
  NarrationErrorCode,
  NarrationProgress,
  NarrationRequest,
  WorkerRequest,
  WorkerResponse,
} from './protocol';
import { buildScript, type ScriptChunk } from './text';
import { buildTimeline, spreadWords, type SpokenChunk } from './timing';

declare const self: DedicatedWorkerGlobalScope;

const STYLE_SIZE = 256;
const MAX_THREADS = 6;
const MAX_CACHED_CHUNKS = 600;

type Speech = SpokenChunk & { audio: Float32Array };
type Report = (progress: NarrationProgress) => void;

class Cancelled extends Error {}

let sessionPromise: Promise<ort.InferenceSession> | null = null;
let cancelRequested = false;
const voiceStyles = new Map<string, Float32Array>();
/** Speech by text, voice and speed, so edits and pitch changes redo only what changed. */
const speechCache = new Map<string, Speech>();

function getSession(report: Report): Promise<ort.InferenceSession> {
  sessionPromise ??= (async () => {
    ort.env.wasm.wasmPaths = {
      mjs: new URL(ortMjsUrl, self.location.origin).href,
      wasm: new URL(ortWasmUrl, self.location.origin).href,
    };
    ort.env.wasm.numThreads = self.crossOriginIsolated
      ? Math.max(1, Math.min(MAX_THREADS, navigator.hardwareConcurrency || 1))
      : 1;
    const model = await loadModel((loaded, total) => report({ stage: 'download', loaded, total }));
    report({ stage: 'prepare' });
    return ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  })().catch((error: unknown) => {
    sessionPromise = null;
    throw error;
  });
  return sessionPromise;
}

async function getStyle(voice: Voice, tokenCount: number): Promise<Float32Array> {
  let styles = voiceStyles.get(voice.id);
  if (!styles) {
    const response = await fetch(voice.file).catch(() => null);
    if (!response?.ok) throw new ModelDownloadError('network');
    styles = new Float32Array(await response.arrayBuffer());
    voiceStyles.set(voice.id, styles);
  }
  const row = Math.min(tokenCount, styles.length / STYLE_SIZE - 1);
  return styles.slice(row * STYLE_SIZE, (row + 1) * STYLE_SIZE);
}

/** Boundaries of each phoneme in seconds, from the frame counts the model reports. */
function phonemeEdges(durations: ort.Tensor | undefined, count: number, seconds: number): Float64Array | null {
  if (!durations || durations.data.length < count + 2) return null;
  const frames = Array.from(durations.data as ArrayLike<number | bigint>, Number);
  const total = frames.reduce((sum, frame) => sum + frame, 0);
  if (!(total > 0)) return null;
  const edges = new Float64Array(count + 1);
  // The first frame count belongs to the start-of-text padding token.
  let elapsed = frames[0] ?? 0;
  for (let i = 0; i <= count; i++) {
    edges[i] = (elapsed / total) * seconds;
    elapsed += frames[i + 1] ?? 0;
  }
  return edges;
}

async function speak(
  session: ort.InferenceSession,
  chunk: ScriptChunk,
  voice: Voice,
  speed: number,
): Promise<Speech | null> {
  const phonemes = await toPhonemes(chunk.words.map((word) => word.spoken).join(' '), voice.language);
  const symbols = [...phonemes].slice(0, MODEL_MAX_TOKENS);
  const tokens = toTokenIds(symbols.join(''));
  if (tokens.length === 0) return null;

  const ids = BigInt64Array.from([0, ...tokens, 0], BigInt);
  const result = await session.run({
    input_ids: new ort.Tensor('int64', ids, [1, ids.length]),
    style: new ort.Tensor('float32', await getStyle(voice, tokens.length), [1, STYLE_SIZE]),
    speed: new ort.Tensor('float32', Float32Array.of(speed), [1]),
  });
  const waveform = result['waveform'];
  if (!waveform || !(waveform.data instanceof Float32Array)) throw new Error('Unexpected model output');

  const raw = waveform.data;
  const { from, to } = speechBounds(raw, MODEL_SAMPLE_RATE);
  if (to <= from) return null;
  const audio = raw.slice(from, to);
  const duration = audio.length / MODEL_SAMPLE_RATE;
  const shift = from / MODEL_SAMPLE_RATE;

  const edges = phonemeEdges(result['durations'], symbols.length, raw.length / MODEL_SAMPLE_RATE);
  let words = spreadWords(chunk, duration);
  if (edges) {
    const spokenIndexes: number[] = [];
    symbols.forEach((symbol, i) => {
      if (symbol !== ' ') spokenIndexes.push(i);
    });
    const perWord: string[] = [];
    for (const word of chunk.words) perWord.push((await toPhonemes(word.spoken, voice.language)).replace(/ /g, ''));
    const spans = alignWords(perWord, spokenIndexes.map((i) => symbols[i]).join(''));
    const clamp = (time: number) => Math.min(duration, Math.max(0, time - shift));
    words = spans.map((span) => ({
      start: clamp(edges[spokenIndexes[span.from] ?? 0] ?? 0),
      end: clamp(edges[(spokenIndexes[span.to] ?? 0) + 1] ?? duration),
    }));
  }
  return { chunk, words, duration, audio };
}

async function narrate(request: NarrationRequest, report: Report): Promise<Narration> {
  const script = buildScript(request.headline, request.story);
  if (script.length === 0) throw new Error('empty');
  const voice = getVoice(request.voiceId);
  const session = await getSession(report);

  const spoken: Speech[] = [];
  for (const [i, chunk] of script.entries()) {
    // Yield so a cancel message can arrive between sentences.
    await new Promise((resolve) => setTimeout(resolve));
    if (cancelRequested) throw new Cancelled();
    report({ stage: 'speak', done: i, total: script.length });
    const key = JSON.stringify([voice.id, request.speed, chunk.words.map((word) => word.spoken)]);
    const known = speechCache.get(key);
    const speech = known ?? (await speak(session, chunk, voice, request.speed));
    if (!speech) continue;
    if (!known) {
      if (speechCache.size >= MAX_CACHED_CHUNKS) speechCache.clear();
      speechCache.set(key, speech);
    }
    // Times are shared, but caption text and breaks come from the current script.
    spoken.push({ ...speech, chunk });
  }
  if (spoken.length === 0) throw new Error('empty');

  const { offsets, ...timeline } = buildTimeline(spoken, request.pause);
  const audio = new Float32Array(Math.ceil(timeline.duration * MODEL_SAMPLE_RATE));
  spoken.forEach((speech, i) => {
    const shifted = shiftPitch(speech.audio, request.pitch, MODEL_SAMPLE_RATE);
    audio.set(shifted, Math.round((offsets[i] ?? 0) * MODEL_SAMPLE_RATE));
  });
  normaliseLoudness(audio);
  return { audio, sampleRate: MODEL_SAMPLE_RATE, timeline };
}

function errorCode(error: unknown): NarrationErrorCode {
  if (error instanceof ModelDownloadError) return error.reason;
  const message = error instanceof Error ? error.message : String(error);
  if (message === 'empty') return 'empty';
  if (error instanceof RangeError || /memory|allocat|std::bad_alloc/i.test(message)) return 'memory';
  return 'unknown';
}

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, transfer);

self.addEventListener('message', ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'cancel') {
    cancelRequested = true;
    return;
  }
  const { id, request } = data;
  cancelRequested = false;
  narrate(request, (progress) => post({ type: 'progress', id, progress })).then(
    (narration) => post({ type: 'done', id, narration }, [narration.audio.buffer]),
    (error: unknown) => {
      if (error instanceof Cancelled) post({ type: 'cancelled', id });
      else {
        const detail = error instanceof Error ? error.message : String(error);
        post({ type: 'error', id, code: errorCode(error), detail });
      }
    },
  );
});
