/**
 * Voices offered in the studio.
 *
 * To add one: copy its .bin from node_modules/kokoro-js/voices (or the Kokoro
 * model page) into public/voices and add an entry here. Every voice uses the
 * same model download, so extra voices cost visitors about 0.5 MB each.
 */
export interface Voice {
  id: string;
  name: string;
  description: string;
  /** espeak-ng language code used to turn text into phonemes. */
  language: 'en-us' | 'en-gb';
  file: string;
}

export const VOICES = [
  {
    id: 'am_adam',
    name: 'Adam',
    description: 'American male, deep and steady',
    language: 'en-us',
    file: '/voices/am_adam.bin',
  },
] as const satisfies readonly Voice[];

export const DEFAULT_VOICE_ID = VOICES[0].id;

export function getVoice(id: string): Voice {
  return VOICES.find((voice) => voice.id === id) ?? VOICES[0];
}
