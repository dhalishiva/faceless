const SILENCE = 0.006;

/** Where speech starts and ends, with a little room so soft sounds survive. */
export function speechBounds(audio: Float32Array, sampleRate: number): { from: number; to: number } {
  let from = 0;
  while (from < audio.length && Math.abs(audio[from] ?? 0) < SILENCE) from++;
  if (from === audio.length) return { from: 0, to: 0 };
  let to = audio.length;
  while (to > from && Math.abs(audio[to - 1] ?? 0) < SILENCE) to--;
  return {
    from: Math.max(0, from - Math.round(0.02 * sampleRate)),
    to: Math.min(audio.length, to + Math.round(0.06 * sampleRate)),
  };
}

/**
 * Changes pitch without changing length: WSOLA stretches the audio by the pitch
 * ratio, then resampling squeezes it back to the original duration.
 */
export function shiftPitch(input: Float32Array, semitones: number, sampleRate: number): Float32Array {
  if (semitones === 0 || input.length === 0) return input;
  const ratio = 2 ** (semitones / 12);
  const stretched = stretch(input, ratio, sampleRate);
  const output = new Float32Array(input.length);
  for (let i = 0; i < output.length; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const a = stretched[index] ?? 0;
    const b = stretched[index + 1] ?? a;
    output[i] = a + (b - a) * (position - index);
  }
  return output;
}

function stretch(input: Float32Array, factor: number, sampleRate: number): Float32Array {
  const hop = Math.round(0.016 * sampleRate);
  const frame = hop * 2;
  const search = Math.round(0.009 * sampleRate);
  const length = Math.ceil(input.length * factor);
  const output = new Float32Array(length + frame);
  const window = Float32Array.from({ length: frame }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frame));
  const sample = (i: number) => input[i] ?? 0;

  let previous = 0;
  for (let k = 0; k * hop < length; k++) {
    const ideal = Math.round((k * hop) / factor);
    let best = ideal;
    if (k > 0) {
      // The natural continuation of the last frame is what the next must match.
      const target = previous + hop;
      let bestScore = -Infinity;
      for (let offset = -search; offset <= search; offset += 2) {
        let score = 0;
        let energy = 1e-6;
        for (let i = 0; i < hop; i += 4) {
          const value = sample(ideal + offset + i);
          score += value * sample(target + i);
          energy += value * value;
        }
        score /= Math.sqrt(energy);
        if (score > bestScore) {
          bestScore = score;
          best = ideal + offset;
        }
      }
    }
    for (let i = 0; i < frame; i++) {
      const at = k * hop + i;
      // The first half-frame has nothing to overlap with, so it keeps full level.
      const gain = k === 0 && i < hop ? 1 : (window[i] ?? 0);
      if (at < output.length) output[at] = (output[at] ?? 0) + sample(best + i) * gain;
    }
    previous = best;
  }
  return output.subarray(0, length);
}

const TARGET_RMS = 0.14;
const CEILING = 0.94;
const KNEE = 0.7;

/** Brings narration to an even, social-video level and rounds off peaks. */
export function normaliseLoudness(audio: Float32Array): void {
  let sum = 0;
  let voiced = 0;
  for (const value of audio) {
    if (Math.abs(value) > 0.01) {
      sum += value * value;
      voiced++;
    }
  }
  if (voiced === 0) return;
  const gain = Math.min(6, TARGET_RMS / Math.sqrt(sum / voiced));
  applyGain(audio, gain);
}

export function applyGain(audio: Float32Array, gain: number): void {
  for (let i = 0; i < audio.length; i++) {
    const value = (audio[i] ?? 0) * gain;
    const level = Math.abs(value);
    audio[i] =
      level <= KNEE ? value : Math.sign(value) * (KNEE + (CEILING - KNEE) * Math.tanh((level - KNEE) / (CEILING - KNEE)));
  }
}

/** Doubles the sample rate (24 to 48 kHz) with a half-band filter. */
export function upsample2x(input: Float32Array): Float32Array {
  const taps = [0.6328, -0.2045, 0.1127, -0.0693, 0.0437, -0.0271, 0.0161, -0.0044];
  const scale = 0.5 / taps.reduce((sum, tap) => sum + tap, 0);
  const output = new Float32Array(input.length * 2);
  for (let i = 0; i < input.length; i++) {
    output[i * 2] = input[i] ?? 0;
    let between = 0;
    for (let k = 0; k < taps.length; k++) {
      between += (taps[k] ?? 0) * ((input[i - k] ?? 0) + (input[i + 1 + k] ?? 0));
    }
    output[i * 2 + 1] = between * scale;
  }
  return output;
}

export function toWav(audio: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + audio.length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + audio.length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, audio.length * 2, true);
  for (let i = 0; i < audio.length; i++) {
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, audio[i] ?? 0)) * 32767, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}
