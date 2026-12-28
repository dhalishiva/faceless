import { z } from 'zod';
import { DEFAULT_BACKGROUND } from '@/config/backgrounds';
import { CAPTION_FONTS, HIGHLIGHT_COLOURS } from '@/config/captions';
import { DEFAULT_VOICE_ID } from '@/config/voices';

export const LIMITS = {
  headline: 200,
  story: 20_000,
  credit: 60,
  speed: { min: 0.7, max: 1.6, step: 0.05 },
  pitch: { min: -6, max: 6, step: 1 },
  pause: { min: 0, max: 1, step: 0.05 },
  volume: { min: 10, max: 100, step: 5 },
  captionSize: { min: 70, max: 140, step: 5 },
  captionY: { min: 20, max: 80, step: 5 },
  wordsShown: { min: 1, max: 5, step: 1 },
} as const;

const range = ({ min, max }: { min: number; max: number }) => z.number().min(min).max(max);
const ids = <T extends string>(items: readonly { id: T }[]) => z.enum(items.map((item) => item.id) as [T, ...T[]]);

export const projectSchema = z.object({
  headline: z.string().max(LIMITS.headline),
  story: z.string().max(LIMITS.story),
  community: z.string().max(LIMITS.credit),
  author: z.string().max(LIMITS.credit),
  voice: z.object({
    id: z.string(),
    speed: range(LIMITS.speed),
    pitch: range(LIMITS.pitch),
    pause: range(LIMITS.pause),
    volume: range(LIMITS.volume),
  }),
  backgroundId: z.string(),
  captions: z.object({
    font: ids(CAPTION_FONTS),
    highlight: ids(HIGHLIGHT_COLOURS),
    size: range(LIMITS.captionSize),
    y: range(LIMITS.captionY),
    wordsShown: range(LIMITS.wordsShown),
  }),
});

export type Project = z.infer<typeof projectSchema>;
export type VoiceSettings = Project['voice'];
export type CaptionSettings = Project['captions'];

export const DEFAULT_PROJECT: Project = {
  headline: '',
  story: '',
  community: '',
  author: '',
  voice: { id: DEFAULT_VOICE_ID, speed: 1.15, pitch: 0, pause: 0.3, volume: 100 },
  backgroundId: DEFAULT_BACKGROUND.id,
  captions: { font: 'montserrat', highlight: 'yellow', size: 100, y: 45, wordsShown: 3 },
};

/** Written for StoryLoop, so visitors can try the tool without borrowing a story. */
export const EXAMPLE_STORY = {
  headline: 'My new flat has a doorbell. I never installed one.',
  story: `The first night, it rang at 3:15.

I checked the hallway. Empty. No button by the door, no wires, just old paint.

The next morning I asked my neighbour if hers ever did that. She put down her shopping and looked at my door for a long time.

"It used to," she said. "Until the last tenant answered it."

That night I sat on the floor with every light on. 3:15 came. Silence. I actually laughed.

Then, very politely, somebody knocked.

From inside the wardrobe.`,
} as const;
