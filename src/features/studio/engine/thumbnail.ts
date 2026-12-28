import type { Background } from '@/config/backgrounds';
import { coverRect, drawFrame, loadSceneFonts, STAGE, type Scene } from './scene';

const JPEG_QUALITY = 0.92;
const CLIP_TIMEOUT_MS = 12_000;

interface Still {
  image: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

/** One full-size frame of the clip. */
function frameAt(url: string, seconds: number): Promise<Still> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const release = () => {
      video.removeAttribute('src');
      video.load();
    };
    const timer = setTimeout(() => fail(), CLIP_TIMEOUT_MS);
    const fail = () => {
      clearTimeout(timer);
      video.onloadeddata = video.onseeked = video.onerror = null;
      release();
      reject(new Error('The background clip did not load'));
    };
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onerror = fail;
    const succeed = () => {
      clearTimeout(timer);
      video.onloadeddata = video.onseeked = video.onerror = null;
      resolve({ image: video, width: video.videoWidth, height: video.videoHeight, release });
    };
    video.onloadeddata = () => {
      if (seconds === 0) {
        succeed();
        return;
      }
      video.onseeked = succeed;
      video.currentTime = seconds;
    };
    video.src = url;
    video.load();
  });
}

/** Fallback for browsers that hold back video data, such as phones saving power. */
async function poster(url: string): Promise<Still> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return { image, width: image.naturalWidth, height: image.naturalHeight, release: () => undefined };
}

/** The opening card on the chosen background, as a full-size vertical JPEG. */
export async function renderThumbnail(scene: Scene, background: Background): Promise<Blob> {
  const [still] = await Promise.all([
    frameAt(background.video, background.thumbnailAt).catch(() => poster(background.poster)),
    loadSceneFonts(scene.captions),
  ]);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = STAGE.width;
    canvas.height = STAGE.height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas is not available');
    const rect = coverRect(still.width, still.height);
    drawFrame(ctx, scene, {
      time: 0,
      drawBackground: (context) => context.drawImage(still.image, rect.x, rect.y, rect.width, rect.height),
    });
    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be saved'))),
        'image/jpeg',
        JPEG_QUALITY,
      );
    });
  } finally {
    still.release();
  }
}
