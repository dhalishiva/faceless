import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_VOICE_ID, VOICE_GROUPS, VOICES } from '@/config/voices';

/** 510 style rows of 256 32-bit numbers. */
const VOICE_FILE_BYTES = 510 * 256 * 4;

describe('voices', () => {
  it('starts with Adam', () => expect(DEFAULT_VOICE_ID).toBe('am_adam'));

  it('offers at least five male and five female voices', () => {
    for (const { voices } of VOICE_GROUPS) expect(voices.length).toBeGreaterThanOrEqual(5);
  });

  it.each(VOICES.map((voice) => [voice.name, voice] as const))('%s has a complete voice file', (_, voice) => {
    expect(statSync(`public${voice.file}`).size).toBe(VOICE_FILE_BYTES);
  });
});
