import { describe, expect, it } from 'vitest';
import { applyGain, normaliseLoudness, shiftPitch, speechBounds, toWav, upsample2x } from '@/features/studio/engine/audio';

const RATE = 24_000;
const tone = (frequency: number, seconds = 0.5, level = 0.4, rate = RATE) =>
  Float32Array.from({ length: seconds * rate }, (_, i) => level * Math.sin((2 * Math.PI * frequency * i) / rate));

function frequencyOf(audio: Float32Array, rate = RATE): number {
  const middle = audio.subarray(audio.length * 0.2, audio.length * 0.8);
  let crossings = 0;
  for (let i = 1; i < middle.length; i++) if ((middle[i - 1] ?? 0) < 0 && (middle[i] ?? 0) >= 0) crossings++;
  return (crossings * rate) / middle.length;
}

describe('pitch', () => {
  it.each([[12, 400], [-12, 100], [5, 266.97], [-3, 168.18]])('moves %i semitones without changing length', (semitones, expected) => {
    const input = tone(200, 1);
    const output = shiftPitch(input, semitones, RATE);
    expect(output).toHaveLength(input.length);
    expect(Math.abs(frequencyOf(output) - expected) / expected).toBeLessThan(0.03);
  });
  it('returns the audio untouched at 0', () => {
    const input = tone(200);
    expect(shiftPitch(input, 0, RATE)).toBe(input);
  });
});

it('trims silence around speech', () => {
  const audio = new Float32Array(RATE);
  audio.set(tone(200, 0.25), RATE / 2);
  const { from, to } = speechBounds(audio, RATE);
  expect(from / RATE).toBeCloseTo(0.48, 2);
  expect(to / RATE).toBeCloseTo(0.81, 2);
});

it('never lets loud audio clip', () => {
  const loud = tone(200, 0.2, 0.9);
  applyGain(loud, 4);
  expect(Math.max(...loud)).toBeLessThanOrEqual(0.94);
  const quiet = tone(200, 0.2, 0.05);
  normaliseLoudness(quiet);
  expect(Math.max(...quiet)).toBeGreaterThan(0.15);
});

it('doubles the sample rate and keeps the tone', () => {
  const output = upsample2x(tone(440));
  expect(output).toHaveLength(RATE);
  expect(frequencyOf(output, RATE * 2)).toBeCloseTo(440, -1);
  expect(Math.max(...output)).toBeLessThan(0.42);
});

it('writes a valid WAV header', async () => {
  const wav = toWav(tone(200, 0.1), RATE);
  expect(wav.size).toBe(44 + 2400 * 2);
});
