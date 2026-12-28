import type { Timeline, TimedWord } from './timing';

export interface CaptionGroup {
  words: TimedWord[];
  start: number;
  end: number;
}

const MAX_GROUP_CHARS = 20;
const LINGER = 0.35;
const ENDS_PHRASE = /[.,!?;:…—]$/;

/** Groups words into the short bursts shown on screen. */
export function groupCaptions(timeline: Timeline, wordsShown: number): CaptionGroup[] {
  const spoken = timeline.words.filter((word) => word.start >= timeline.headlineEnd - 0.01);
  const groups: TimedWord[][] = [];
  let current: TimedWord[] = [];
  let length = 0;

  for (const word of spoken) {
    const last = current.at(-1);
    const full =
      last !== undefined &&
      (current.length >= wordsShown ||
        last.paragraph !== word.paragraph ||
        ENDS_PHRASE.test(last.text) ||
        length + word.text.length + 1 > MAX_GROUP_CHARS);
    if (full) {
      groups.push(current);
      current = [];
      length = 0;
    }
    current.push(word);
    length += word.text.length + 1;
  }
  if (current.length > 0) groups.push(current);

  return groups.map((words, i) => {
    const start = words[0]?.start ?? 0;
    const spokenEnd = words.at(-1)?.end ?? start;
    const next = groups[i + 1]?.[0]?.start ?? Infinity;
    return { words, start, end: Math.min(next, spokenEnd + LINGER) };
  });
}

/** Binary search, because the renderer asks on every frame. */
export function findGroup(groups: readonly CaptionGroup[], time: number): CaptionGroup | null {
  let low = 0;
  let high = groups.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const group = groups[middle];
    if (!group) return null;
    if (time < group.start) high = middle - 1;
    else if (time >= group.end) low = middle + 1;
    else return group;
  }
  return null;
}
