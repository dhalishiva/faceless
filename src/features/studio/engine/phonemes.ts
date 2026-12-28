import { phonemize } from 'phonemizer';
import type { Voice } from '@/config/voices';

/** Kokoro's phoneme vocabulary, from the model's tokenizer. */
const VOCAB: Record<string, number> = {
  ';': 1, ':': 2, ',': 3, '.': 4, '!': 5, '?': 6, '—': 9, '…': 10, '"': 11, '(': 12, ')': 13, '“': 14, '”': 15,
  ' ': 16, '\u0303': 17, 'ʣ': 18, 'ʥ': 19, 'ʦ': 20, 'ʨ': 21, 'ᵝ': 22, 'ꭧ': 23, A: 24, I: 25, O: 31, Q: 33, S: 35,
  T: 36, W: 39, Y: 41, 'ᵊ': 42, a: 43, b: 44, c: 45, d: 46, e: 47, f: 48, h: 50, i: 51, j: 52, k: 53, l: 54, m: 55,
  n: 56, o: 57, p: 58, q: 59, r: 60, s: 61, t: 62, u: 63, v: 64, w: 65, x: 66, y: 67, z: 68, 'ɑ': 69, 'ɐ': 70,
  'ɒ': 71, 'æ': 72, 'β': 75, 'ɔ': 76, 'ɕ': 77, 'ç': 78, 'ɖ': 80, 'ð': 81, 'ʤ': 82, 'ə': 83, 'ɚ': 85, 'ɛ': 86,
  'ɜ': 87, 'ɟ': 90, 'ɡ': 92, 'ɥ': 99, 'ɨ': 101, 'ɪ': 102, 'ʝ': 103, 'ɯ': 110, 'ɰ': 111, 'ŋ': 112, 'ɳ': 113,
  'ɲ': 114, 'ɴ': 115, 'ø': 116, 'ɸ': 118, 'θ': 119, 'œ': 120, 'ɹ': 123, 'ɾ': 125, 'ɻ': 126, 'ʁ': 128, 'ɽ': 129,
  'ʂ': 130, 'ʃ': 131, 'ʈ': 132, 'ʧ': 133, 'ʊ': 135, 'ʋ': 136, 'ʌ': 138, 'ɣ': 139, 'ɤ': 140, 'χ': 142, 'ʎ': 143,
  'ʒ': 147, 'ʔ': 148, 'ˈ': 156, 'ˌ': 157, 'ː': 158, 'ʰ': 162, 'ʲ': 164, '↓': 169, '→': 171, '↗': 172, '↘': 173,
  'ᵻ': 177,
};

const PUNCTUATION = /([;:,.!?—…]+)/;

function normalise(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/["“”«»()[\]]/g, '')
    .replace(/\.{3,}/g, '…')
    .replace(/\s[–-]\s/g, ' — ')
    .replace(/\bDr\.(?= [A-Z])/g, 'Doctor')
    .replace(/\bMr\.(?= [A-Z])/g, 'Mister')
    .replace(/\bMrs\.(?= [A-Z])/g, 'Missus')
    .replace(/\bMs\.(?= [A-Z])/g, 'Miss')
    .replace(/\betc\./gi, 'etcetera')
    // Keep decimals and initials whole; other full stops split the sentence.
    .replace(/(\d)\.(\d)/g, '$1 point $2')
    .replace(/\b([A-Z])\.(?=[A-Z]\b)/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toKokoro(phonemes: string, language: Voice['language']): string {
  const out = phonemes.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l');
  return language === 'en-us' ? out.replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di') : out;
}

const cache = new Map<string, string>();

async function phonemizeSegment(text: string, language: Voice['language']): Promise<string> {
  const key = `${language}|${text}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const result = (await phonemize(text, language === 'en-us' ? 'en-us' : 'en')).join(' ');
  const value = [...toKokoro(result, language)].filter((char) => char in VOCAB).join('');
  cache.set(key, value);
  return value;
}

/** Text to the phoneme string Kokoro reads, punctuation kept for its rhythm. */
export async function toPhonemes(text: string, language: Voice['language']): Promise<string> {
  let out = '';
  for (const segment of normalise(text).split(PUNCTUATION)) {
    if (segment === '') continue;
    if (PUNCTUATION.test(segment)) {
      out = out.trimEnd() + segment.slice(0, 1);
    } else if (/[\p{L}\p{N}]/u.test(segment)) {
      const phonemes = await phonemizeSegment(segment.trim(), language);
      if (phonemes) out += (out === '' ? '' : ' ') + phonemes.trim();
    }
  }
  return out;
}

export function toTokenIds(phonemes: string): number[] {
  return [...phonemes].map((char) => VOCAB[char]).filter((id) => id !== undefined);
}
