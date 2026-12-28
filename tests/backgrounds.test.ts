import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BACKGROUNDS, DEFAULT_BACKGROUND } from '@/config/backgrounds';

/** Visitors download the clip they pick, so none may be heavy. */
const MAX_CLIP_BYTES = 7_000_000;
const MAX_POSTER_BYTES = 80_000;

describe('backgrounds', () => {
  it('offers fourteen, starting with Block run', () => {
    expect(BACKGROUNDS).toHaveLength(14);
    expect(DEFAULT_BACKGROUND.id).toBe('block-run');
  });

  it('has no repeated ids or names', () => {
    expect(new Set(BACKGROUNDS.map(({ id }) => id)).size).toBe(BACKGROUNDS.length);
    expect(new Set(BACKGROUNDS.map(({ name }) => name)).size).toBe(BACKGROUNDS.length);
  });

  it.each(BACKGROUNDS.map((background) => [background.name, background] as const))('%s has light files', (_, background) => {
    expect(statSync(`public${background.video}`).size).toBeLessThan(MAX_CLIP_BYTES);
    expect(statSync(`public${background.poster}`).size).toBeLessThan(MAX_POSTER_BYTES);
  });
});
