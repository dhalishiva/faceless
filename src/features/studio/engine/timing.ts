import type { ScriptChunk } from './text';

export interface TimedWord {
  text: string;
  start: number;
  end: number;
  paragraph: number;
}

export interface Timeline {
  words: TimedWord[];
  /** When the title card gives way to captions. 0 when there is no headline. */
  headlineEnd: number;
  /** Quiet points between paragraphs, where a long video can be split. */
  breaks: number[];
  duration: number;
}

export const HEADLINE_PAUSE = 0.35;
export const LEAD_IN = 0.2;
export const TAIL = 0.7;

/** Adam reads about this many words a minute at speed 1, before added pauses. */
const BASE_WORDS_PER_MINUTE = 196;

/** Extra silence after a chunk, on top of the short pause the voice leaves itself. */
export function pauseAfter(chunk: ScriptChunk, pause: number): number {
  switch (chunk.breakAfter) {
    case 'headline':
      return pause + HEADLINE_PAUSE;
    case 'paragraph':
      return pause;
    case 'sentence':
      return pause * 0.55;
    case 'none':
      return 0;
  }
}

/** Relative time a word takes to say; punctuation adds a beat. */
export function wordWeight(spoken: string): number {
  const letters = spoken.replace(/[^\p{L}\p{N}]/gu, '').length;
  const beat = /[.!?…]$/.test(spoken) ? 3 : /[,;:—]$/.test(spoken) ? 1.5 : 0;
  return 1.6 + letters + beat;
}

export interface SpokenChunk {
  chunk: ScriptChunk;
  /** Word times relative to the start of the chunk. */
  words: { start: number; end: number }[];
  duration: number;
}

export function buildTimeline(chunks: readonly SpokenChunk[], pause: number): Timeline & { offsets: number[] } {
  const words: TimedWord[] = [];
  const breaks: number[] = [];
  const offsets: number[] = [];
  let headlineEnd = 0;
  let cursor = LEAD_IN;

  for (const { chunk, words: times, duration } of chunks) {
    offsets.push(cursor);
    chunk.words.forEach((word, i) => {
      const time = times[i] ?? { start: 0, end: duration };
      words.push({ text: word.text, paragraph: word.paragraph, start: cursor + time.start, end: cursor + time.end });
    });
    const gap = pauseAfter(chunk, pause);
    cursor += duration;
    if (chunk.breakAfter === 'headline') headlineEnd = cursor + gap * 0.6;
    if (chunk.breakAfter === 'paragraph') breaks.push(cursor + gap / 2);
    cursor += gap;
  }
  breaks.pop();
  return { words, headlineEnd, breaks, duration: cursor + TAIL, offsets };
}

/** Silent stand-in used for the preview and length estimate before a voice exists. */
export function estimateTimeline(script: readonly ScriptChunk[], speed: number, pause: number): Timeline {
  const secondsPerWord = 60 / (BASE_WORDS_PER_MINUTE * speed);
  const spoken = script.map((chunk): SpokenChunk => {
    const duration = chunk.words.length * secondsPerWord;
    return { chunk, duration, words: spreadWords(chunk, duration) };
  });
  const { words, headlineEnd, breaks, duration } = buildTimeline(spoken, pause);
  return { words, headlineEnd, breaks, duration };
}

export function spreadWords(chunk: ScriptChunk, duration: number): { start: number; end: number }[] {
  const weights = chunk.words.map((word) => wordWeight(word.spoken));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let at = 0;
  return weights.map((weight) => {
    const start = (at / total) * duration;
    at += weight;
    return { start, end: (at / total) * duration };
  });
}

/** YouTube Shorts allow up to three minutes; this leaves a margin. */
export const SHORT_MAX_SECONDS = 175;

/** Cuts a long timeline into parts of similar length at paragraph breaks. */
export function splitForShorts(timeline: Timeline, maxSeconds = SHORT_MAX_SECONDS): { start: number; end: number }[] {
  const { duration, breaks } = timeline;
  for (let parts = Math.ceil(duration / maxSeconds); parts <= breaks.length + 1; parts++) {
    const cuts = [0];
    for (let i = 1; i < parts; i++) {
      const ideal = (duration * i) / parts;
      const previous = cuts.at(-1) ?? 0;
      const options = breaks.filter((point) => point > previous);
      if (options.length === 0) break;
      cuts.push(options.reduce((best, point) => (Math.abs(point - ideal) < Math.abs(best - ideal) ? point : best)));
    }
    cuts.push(duration);
    const ranges = cuts.slice(1).map((end, i) => ({ start: cuts[i] ?? 0, end }));
    if (ranges.every(({ start, end }) => end - start <= maxSeconds)) return ranges;
  }
  // One paragraph is longer than a Short: fall back to even cuts between words.
  const parts = Math.ceil(duration / maxSeconds);
  const wordEnds = timeline.words.map((word) => word.end);
  const cuts = Array.from({ length: parts + 1 }, (_, i) => {
    if (i === 0) return 0;
    if (i === parts) return duration;
    const limit = (duration * i) / parts;
    return wordEnds.reduce((best, end) => (end <= limit ? end : best), limit);
  });
  return cuts.slice(1).map((end, i) => ({ start: cuts[i] ?? 0, end }));
}
