import { z } from 'zod';
import manifest from './backgrounds.json';

/** `credit` and `licence` are required so no clip ships without known rights. */
const backgroundSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  video: z.string().startsWith('/backgrounds/'),
  poster: z.string().startsWith('/backgrounds/'),
  /** The moment, in seconds, that looks best behind the headline. */
  thumbnailAt: z.number().min(0).default(0),
  credit: z.string().min(1),
  licence: z.string().min(1),
});
export type Background = z.infer<typeof backgroundSchema>;

export const BACKGROUNDS: readonly Background[] = z.array(backgroundSchema).min(1).parse(manifest);

const [firstBackground] = BACKGROUNDS;
if (!firstBackground) throw new Error('backgrounds.json must list at least one clip');
export const DEFAULT_BACKGROUND: Background = firstBackground;

export function getBackground(id: string): Background {
  return BACKGROUNDS.find((background) => background.id === id) ?? DEFAULT_BACKGROUND;
}
