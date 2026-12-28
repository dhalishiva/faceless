import { toSpokenForms } from './spoken-form';

export type BreakKind = 'headline' | 'paragraph' | 'sentence' | 'none';

export interface ScriptWord {
  /** What the caption shows. */
  text: string;
  /** What the voice says. Usually the same, but "$20" is read "20 dollars". */
  spoken: string;
  paragraph: number;
}

/** A stretch of words synthesised in one go. */
export interface ScriptChunk {
  words: ScriptWord[];
  breakAfter: BreakKind;
}

const CHUNK_TARGET_CHARS = 160;
const CHUNK_MAX_CHARS = 280;
const HAS_SPEECH = /[\p{L}\p{N}]/u;
const SENTENCE_END = /[.!?…]["'”’)\]]*$/;
const CLAUSE_END = /[,;:—–-]["'”’)\]]*$/;

/** Removes the Markdown and invisible characters that come along with a pasted post. */
export function cleanPastedText(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/!?\[([^\]\n]+)\]\((?:https?:)?[^)\s]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^[ \t]*(?:>+|#{1,6}|[*+-])[ \t]+/gm, '')
    .replace(/^[ \t]*(?:[-*_][ \t]*){3,}$/gm, '')
    .replace(/(\*\*|__|~~|\^\^)(?=\S)(.+?)(?<=\S)\1/g, '$2')
    .replace(/(^|[\s"“(])[*_](?=\S)([^*_\n]+?)(?<=\S)[*_](?=$|[\s"”).,!?;:])/gm, '$1$2')
    .replace(/&amp;/g, '&')
    .replace(/&#x200B;/gi, '');
}

function toWords(paragraph: string, index: number): ScriptWord[] {
  const tokens: string[] = [];
  for (const raw of paragraph.split(/\s+/)) {
    const token = raw.replace(/["“”„]/g, '');
    if (token === '') continue;
    // A lone dash or symbol has nothing to say, but still marks a pause.
    if (!HAS_SPEECH.test(token)) {
      const last = tokens.at(-1);
      if (last !== undefined && /^[—–-]+$/.test(token) && !/[.,!?;:—…]$/.test(last)) {
        tokens[tokens.length - 1] = `${last},`;
      }
      continue;
    }
    tokens.push(token);
  }
  const spoken = toSpokenForms(tokens);
  return tokens.map((text, i) => ({ text, spoken: spoken[i] ?? text, paragraph: index }));
}

function chunkParagraph(words: ScriptWord[], breakAfter: BreakKind): ScriptChunk[] {
  const chunks: ScriptChunk[] = [];
  let current: ScriptWord[] = [];
  let length = 0;

  const push = (kind: BreakKind) => {
    if (current.length > 0) chunks.push({ words: current, breakAfter: kind });
    current = [];
    length = 0;
  };

  words.forEach((word) => {
    current.push(word);
    length += word.spoken.length + 1;
    if (SENTENCE_END.test(word.text) && length >= CHUNK_TARGET_CHARS / 2) push('sentence');
    else if (length >= CHUNK_TARGET_CHARS && CLAUSE_END.test(word.text)) push('none');
    else if (length >= CHUNK_MAX_CHARS) push('none');
  });
  push(breakAfter);

  const last = chunks.at(-1);
  if (last) last.breakAfter = breakAfter;
  return chunks;
}

/** Splits a headline and story into the pieces the voice reads. */
export function buildScript(headline: string, story: string): ScriptChunk[] {
  const title = cleanPastedText(headline).replace(/\s+/g, ' ').trim();
  const paragraphs = cleanPastedText(story)
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => HAS_SPEECH.test(paragraph));

  const chunks = HAS_SPEECH.test(title) ? chunkParagraph(toWords(title, 0), 'headline') : [];
  paragraphs.forEach((paragraph, i) => {
    chunks.push(...chunkParagraph(toWords(paragraph, i + 1), 'paragraph'));
  });
  return chunks;
}

export function countWords(chunks: readonly ScriptChunk[]): number {
  return chunks.reduce((total, chunk) => total + chunk.words.length, 0);
}
