import { describe, expect, it } from 'vitest';
import { alignWords } from '@/features/studio/engine/align';
import { findGroup, groupCaptions } from '@/features/studio/engine/captions';
import { thumbnailFileName, videoFileName } from '@/features/studio/engine/file-name';
import { buildScript } from '@/features/studio/engine/text';
import { estimateTimeline, splitForShorts } from '@/features/studio/engine/timing';

const story = (paragraphs: number, words = 60) =>
  Array.from({ length: paragraphs }, () => `${Array(words).fill('word').join(' ')}.`).join('\n\n');
const timelineFor = (text: string, headline = 'Title here') => estimateTimeline(buildScript(headline, text), 1, 0.3);

describe('word alignment', () => {
  it('finds words even when the sentence merges and reshapes them', () => {
    // "of the" is spoken as one unit with different vowels.
    expect(alignWords(['aʊt', 'ʌv', 'ðə', 'kɑɹ'], 'aʊɾəvðəkɑɹ')).toEqual([
      { from: 0, to: 2 }, { from: 3, to: 4 }, { from: 5, to: 6 }, { from: 7, to: 9 },
    ]);
  });
  it('copes with empty input', () => {
    expect(alignWords(['', 'a'], '')).toEqual([{ from: 0, to: 0 }, { from: 0, to: 0 }]);
  });
});

describe('captions', () => {
  const timeline = timelineFor('Hey! I was only waiting for the rain to stop.\n\nThen it did.');
  const groups = groupCaptions(timeline, 3);
  it('leaves the headline to the title card and never crosses a sentence', () => {
    expect(groups[0]?.words.map((word) => word.text)).toEqual(['Hey!']);
    for (const group of groups) expect(group.words.length).toBeLessThanOrEqual(3);
  });
  it('never shows two groups at once', () => {
    groups.slice(1).forEach((group, i) => expect(group.start).toBeGreaterThanOrEqual(groups[i]?.end ?? 0));
  });
  it('finds the group for a moment in time', () => {
    const second = groups[1];
    expect(second && findGroup(groups, second.start + 0.01)).toBe(second);
    expect(findGroup(groups, 0)).toBeNull();
  });
});

describe('splitting for Shorts', () => {
  it('leaves a short video whole', () => {
    const timeline = timelineFor(story(2));
    expect(splitForShorts(timeline)).toEqual([{ start: 0, end: timeline.duration }]);
  });
  it('covers the whole video with parts that all fit', () => {
    const timeline = timelineFor(story(25));
    const parts = splitForShorts(timeline);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts[0]?.start).toBe(0);
    expect(parts.at(-1)?.end).toBe(timeline.duration);
    parts.forEach((part, i) => {
      expect(part.end - part.start).toBeLessThanOrEqual(175);
      if (i > 0) expect(part.start).toBe(parts[i - 1]?.end);
    });
  });
  it('still splits a story with no paragraph breaks', () => {
    const parts = splitForShorts(timelineFor(story(1, 1500), ''));
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) expect(part.end - part.start).toBeLessThanOrEqual(180);
  });
});

it('makes safe file names', () => {
  expect(videoFileName('My café? <Haunted>!', { index: 0, count: 1 })).toBe('my-cafe-haunted.mp4');
  expect(videoFileName('हिंदी', { index: 1, count: 3 })).toBe('storyloop-video-part-2.mp4');
  expect(thumbnailFileName('I live alone.')).toBe('i-live-alone-thumbnail.jpg');
});
