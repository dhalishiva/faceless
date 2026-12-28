/**
 * Voices offered in the studio. The first one is the default.
 *
 * To add one: copy its .bin from node_modules/kokoro-js/voices (or the Kokoro
 * model page) into public/voices and add an entry here. Every voice uses the
 * same model download, so a voice costs visitors about 0.5 MB, and only when
 * they pick it.
 */
export interface Voice {
  id: string;
  name: string;
  gender: 'male' | 'female';
  description: string;
  /** espeak-ng language code used to turn text into phonemes. */
  language: 'en-us' | 'en-gb';
  /** Reading pace next to Adam's, measured on one sentence. Used to estimate length. */
  pace: number;
  file: string;
}

export const VOICES = [
  {
    id: 'am_adam',
    name: 'Adam',
    gender: 'male',
    description: 'American, deep and steady',
    language: 'en-us',
    pace: 1,
    file: '/voices/am_adam.bin',
  },
  {
    id: 'am_michael',
    name: 'Michael',
    gender: 'male',
    description: 'American, deep and unhurried',
    language: 'en-us',
    pace: 0.87,
    file: '/voices/am_michael.bin',
  },
  {
    id: 'am_puck',
    name: 'Puck',
    gender: 'male',
    description: 'American, deep, easy pace',
    language: 'en-us',
    pace: 0.9,
    file: '/voices/am_puck.bin',
  },
  {
    id: 'am_onyx',
    name: 'Onyx',
    gender: 'male',
    description: 'American, very deep and unhurried',
    language: 'en-us',
    pace: 0.87,
    file: '/voices/am_onyx.bin',
  },
  {
    id: 'am_fenrir',
    name: 'Fenrir',
    gender: 'male',
    description: 'American, higher and lighter',
    language: 'en-us',
    pace: 0.93,
    file: '/voices/am_fenrir.bin',
  },
  {
    id: 'bm_george',
    name: 'George',
    gender: 'male',
    description: 'British, higher and unhurried',
    language: 'en-gb',
    pace: 0.85,
    file: '/voices/bm_george.bin',
  },
  {
    id: 'af_heart',
    name: 'Heart',
    gender: 'female',
    description: 'American, clear and natural',
    language: 'en-us',
    pace: 0.96,
    file: '/voices/af_heart.bin',
  },
  {
    id: 'af_bella',
    name: 'Bella',
    gender: 'female',
    description: 'American, bright and high',
    language: 'en-us',
    pace: 0.93,
    file: '/voices/af_bella.bin',
  },
  {
    id: 'af_sarah',
    name: 'Sarah',
    gender: 'female',
    description: 'American, medium pitch, quick',
    language: 'en-us',
    pace: 0.98,
    file: '/voices/af_sarah.bin',
  },
  {
    id: 'af_kore',
    name: 'Kore',
    gender: 'female',
    description: 'American, low and unhurried',
    language: 'en-us',
    pace: 0.87,
    file: '/voices/af_kore.bin',
  },
  {
    id: 'af_nicole',
    name: 'Nicole',
    gender: 'female',
    description: 'American, soft whisper, slow',
    language: 'en-us',
    pace: 0.6,
    file: '/voices/af_nicole.bin',
  },
  {
    id: 'bf_emma',
    name: 'Emma',
    gender: 'female',
    description: 'British, medium pitch, quick',
    language: 'en-gb',
    pace: 1.04,
    file: '/voices/bf_emma.bin',
  },
] as const satisfies readonly Voice[];

export const VOICE_GROUPS = [
  { label: 'Male', voices: VOICES.filter((voice) => voice.gender === 'male') },
  { label: 'Female', voices: VOICES.filter((voice) => voice.gender === 'female') },
];

export const DEFAULT_VOICE_ID = VOICES[0].id;

export function getVoice(id: string): Voice {
  return VOICES.find((voice) => voice.id === id) ?? VOICES[0];
}
