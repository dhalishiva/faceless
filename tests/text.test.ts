import { describe, expect, it } from 'vitest';
import { toSpokenForms } from '@/features/studio/engine/spoken-form';
import { buildScript, cleanPastedText, countWords } from '@/features/studio/engine/text';

const say = (text: string) => toSpokenForms(text.split(' ')).join(' ');

describe('spoken forms', () => {
  it.each([
    ['three $20 bills.', 'three 20 dollar bills.'],
    ['paid $1,500 for', 'paid 1500 dollars for'],
    ['June 4, 2013.', 'June 4th, 20 13.'],
    ['in her mid 20s,', 'in her mid twenties,'],
    ['the 7-11, just', 'the 7 11, just'],
    ['I (25F) and', 'I 25 female and'],
    ['at 3:05 and 4:00', 'at 3 oh 5 and 4 o\'clock'],
    ['50% off', '50 percent off'],
    ['on r/scary_stories today', 'on R slash scary stories today'],
    ['walked a mil or so', 'walked a mil or so'],
    ['my MIL said', 'my mother in law said'],
    ['born in 2005', 'born in two thousand 5'],
  ])('reads %s', (written, spoken) => expect(say(written)).toBe(spoken));

  it('returns one entry per word so captions stay aligned', () => {
    const words = 'I paid $20 at 3:15 on r/ask (30M)'.split(' ');
    expect(toSpokenForms(words)).toHaveLength(words.length);
  });
});

describe('pasted text', () => {
  it('drops Markdown, links and invisible characters', () => {
    expect(cleanPastedText('**Bold** and *soft* [link](https://a.b/c) \u200Bend https://x.y/z')).toBe('Bold and soft link end ');
  });
  it('keeps snake_case and multiplication alone', () => {
    expect(cleanPastedText('my_file_name and 2 * 3 * 4')).toBe('my_file_name and 2 * 3 * 4');
  });
});

describe('script', () => {
  it('puts the headline first and marks paragraph breaks', () => {
    const script = buildScript('A title', 'First one.\n\nSecond one.');
    expect(script.map((chunk) => chunk.breakAfter)).toEqual(['headline', 'paragraph', 'paragraph']);
    expect(script[0]?.words.map((word) => word.text)).toEqual(['A', 'title']);
  });
  it('is empty when there is nothing to say', () => {
    expect(buildScript(' ', '\n--- \n *** ')).toEqual([]);
  });
  it('keeps every word of a very long sentence in readable pieces', () => {
    const story = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
    const script = buildScript('', story);
    expect(countWords(script)).toBe(400);
    for (const chunk of script) expect(chunk.words.map((word) => word.spoken).join(' ').length).toBeLessThan(300);
  });
});
