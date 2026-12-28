import { getCaptionFont, getHighlightColour, type CaptionFont } from '@/config/captions';
import type { CaptionSettings } from '../project';
import { findGroup, groupCaptions, type CaptionGroup } from './captions';
import type { Timeline } from './timing';

/** Everything is laid out on this grid and scaled to the canvas it is drawn on. */
export const STAGE = { width: 1080, height: 1920 } as const;

const CAPTION_MAX_WIDTH = 940;
const POP_SECONDS = 0.09;
const PART_LABEL_SECONDS = 2.5;
const INK = '#14213D';

export interface Scene {
  headline: string;
  community: string;
  author: string;
  captions: CaptionSettings;
  timeline: Timeline;
  groups: CaptionGroup[];
}

export type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function createScene(input: Omit<Scene, 'groups'>): Scene {
  return { ...input, groups: groupCaptions(input.timeline, input.captions.wordsShown) };
}

/** Canvas text silently falls back if a font is not loaded first. */
export async function loadSceneFonts(captions: CaptionSettings): Promise<void> {
  const font = getCaptionFont(captions.font);
  await Promise.all([
    document.fonts.load(`${font.weight} 100px "${font.family}"`),
    document.fonts.load('700 60px "Rubik Variable"'),
    document.fonts.load('500 30px "Rubik Variable"'),
  ]);
}

/** Size and offset that fill the stage with a clip of any shape. */
export function coverRect(width: number, height: number): { x: number; y: number; width: number; height: number } {
  const scale = Math.max(STAGE.width / width, STAGE.height / height);
  const w = width * scale;
  const h = height * scale;
  return { x: (STAGE.width - w) / 2, y: (STAGE.height - h) / 2, width: w, height: h };
}

export interface FrameOptions {
  time: number;
  drawBackground: (ctx: Context2D) => void;
  part?: { index: number; count: number; start: number };
}

/** Draws one frame. The preview and the export both call this, so they match. */
export function drawFrame(ctx: Context2D, scene: Scene, { time, drawBackground, part }: FrameOptions): void {
  ctx.save();
  ctx.setTransform(ctx.canvas.width / STAGE.width, 0, 0, ctx.canvas.height / STAGE.height, 0, 0);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  drawBackground(ctx);

  if (scene.headline && time < scene.timeline.headlineEnd) drawTitleCard(ctx, scene);
  else {
    const group = findGroup(scene.groups, time);
    if (group) drawCaption(ctx, group, scene.captions, time);
  }
  if (part && part.index > 0 && time - part.start < PART_LABEL_SECONDS) {
    drawPartLabel(ctx, `Part ${part.index + 1} of ${part.count}`);
  }
  ctx.restore();
}

function fontString(font: CaptionFont, size: number): string {
  return `${font.weight} ${size}px "${font.family}", "Arial Black", sans-serif`;
}

function drawCaption(ctx: Context2D, group: CaptionGroup, captions: CaptionSettings, time: number): void {
  const font = getCaptionFont(captions.font);
  const words = group.words.map((word) => (font.uppercase ? word.text.toUpperCase() : word.text));
  let size = captions.size;
  ctx.font = fontString(font, size);
  const natural = ctx.measureText(words.join(' ')).width;
  if (natural > CAPTION_MAX_WIDTH) {
    size *= CAPTION_MAX_WIDTH / natural;
    ctx.font = fontString(font, size);
  }

  const space = ctx.measureText(' ').width;
  const widths = words.map((word) => ctx.measureText(word).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + space * (words.length - 1);
  const pop = Math.min(1, (time - group.start) / POP_SECONDS);
  const scale = 0.88 + 0.12 * pop;
  let active = 0;
  group.words.forEach((word, i) => {
    if (time >= word.start) active = i;
  });

  ctx.save();
  ctx.translate(STAGE.width / 2, (captions.y / 100) * STAGE.height);
  ctx.scale(scale, scale);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const positions: number[] = [];
  let x = -total / 2;
  for (const width of widths) {
    positions.push(x);
    x += width + space;
  }
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = size * 0.19;
  words.forEach((word, i) => ctx.strokeText(word, (positions[i] ?? 0) + size * 0.02, size * 0.05));
  words.forEach((word, i) => ctx.strokeText(word, positions[i] ?? 0, 0));
  const highlight = getHighlightColour(captions.highlight);
  words.forEach((word, i) => {
    ctx.fillStyle = i === active ? highlight : '#FFFFFF';
    ctx.fillText(word, positions[i] ?? 0, 0);
  });
  ctx.restore();
}

export function wrapText(measure: (text: string) => number, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && measure(candidate) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function drawTitleCard(ctx: Context2D, { headline, community, author }: Scene): void {
  const padding = 52;
  const width = 920;
  const inner = width - padding * 2;
  let size = 66;
  let lines: string[] = [];
  for (; size >= 38; size -= 4) {
    ctx.font = `700 ${size}px "Rubik Variable", sans-serif`;
    lines = wrapText((text) => ctx.measureText(text).width, headline, inner);
    if (lines.length <= 5) break;
  }
  const lineHeight = size * 1.22;
  const credits = [community, author && `Story by ${author}`].filter(Boolean);
  const creditHeight = credits.length > 0 ? 116 : 0;
  const height = padding * 2 + creditHeight + lines.length * lineHeight - size * 0.14;
  const left = (STAGE.width - width) / 2;
  const top = STAGE.height * 0.45 - height / 2;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 40);
  ctx.fill();

  ctx.textAlign = 'left';
  if (creditHeight > 0) {
    const centre = top + padding + 40;
    ctx.fillStyle = '#FFD21F';
    ctx.beginPath();
    ctx.arc(left + padding + 40, centre, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(left + padding + 40, centre, 18, -0.4, Math.PI * 1.45);
    ctx.stroke();
    ctx.textBaseline = 'middle';
    const textLeft = left + padding + 102;
    const maxCredit = inner - 102;
    credits.forEach((credit, i) => {
      ctx.fillStyle = i === 0 ? INK : '#56627A';
      ctx.font = `${i === 0 ? 700 : 500} ${i === 0 ? 34 : 30}px "Rubik Variable", sans-serif`;
      const y = credits.length === 1 ? centre : centre - 20 + i * 42;
      ctx.fillText(credit, textLeft, y, maxCredit);
    });
  }
  ctx.fillStyle = INK;
  ctx.font = `700 ${size}px "Rubik Variable", sans-serif`;
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => ctx.fillText(line, left + padding, top + padding + creditHeight + i * lineHeight, inner));
}

function drawPartLabel(ctx: Context2D, label: string): void {
  ctx.font = '700 44px "Rubik Variable", sans-serif';
  const width = ctx.measureText(label).width + 72;
  ctx.fillStyle = '#FFD21F';
  ctx.beginPath();
  ctx.roundRect((STAGE.width - width) / 2, 300, width, 84, 42);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, STAGE.width / 2, 344);
}
