/**
 * Finds which part of a spoken sentence each written word covers.
 *
 * The phoneme step merges and reshapes words ("of the" becomes one unit), so
 * counting spaces does not work. Instead each word is phonemised on its own and
 * the joined result is matched to the sentence with edit distance.
 */
export function alignWords(wordPhonemes: readonly string[], sentence: string): { from: number; to: number }[] {
  const source = [...wordPhonemes.join('')];
  const target = [...sentence];
  if (source.length === 0 || target.length === 0) return wordPhonemes.map(() => ({ from: 0, to: 0 }));

  const rows = source.length + 1;
  const cols = target.length + 1;
  const cost = new Float32Array(rows * cols);
  for (let i = 1; i < rows; i++) cost[i * cols] = i;
  for (let j = 1; j < cols; j++) cost[j] = j;
  const at = (i: number, j: number) => cost[i * cols + j] ?? 0;
  const swap = (i: number, j: number) => (source[i - 1] === target[j - 1] ? 0 : 1.25);

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      cost[i * cols + j] = Math.min(at(i - 1, j - 1) + swap(i, j), at(i - 1, j) + 1, at(i, j - 1) + 1);
    }
  }

  const matched = new Int32Array(source.length);
  let i = source.length;
  let j = target.length;
  while (i > 0) {
    if (j > 0 && Math.abs(at(i, j) - (at(i - 1, j - 1) + swap(i, j))) < 1e-3) {
      matched[--i] = --j;
    } else if (Math.abs(at(i, j) - (at(i - 1, j) + 1)) < 1e-3) {
      matched[--i] = Math.min(j, target.length - 1);
    } else {
      j--;
    }
  }

  let position = 0;
  return wordPhonemes.map((phonemes) => {
    const length = [...phonemes].length;
    const from = matched[Math.min(position, matched.length - 1)] ?? 0;
    const to = matched[Math.min(position + Math.max(length, 1) - 1, matched.length - 1)] ?? from;
    position += length;
    return { from, to: Math.max(from, to) };
  });
}
