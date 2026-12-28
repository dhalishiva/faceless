import { useCallback, useEffect, useRef, useState } from 'react';
import type { Background } from '@/config/backgrounds';
import { formatDuration } from '@/shared/lib/format';
import { coverRect, drawFrame, loadSceneFonts, type Context2D, type Scene } from '../engine/scene';

interface PreviewPlayerProps {
  scene: Scene;
  background: Background;
  /** Null until a voice exists. The preview then runs silently at the estimated pace. */
  audioUrl: string | null;
  volume: number;
}

const CANVAS_WIDTH = 540;
const CANVAS_HEIGHT = 960;
const CLOCK_UPDATE_MS = 120;

export function PreviewPlayer({ scene, background, audioUrl, volume }: PreviewPlayerProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const time = useRef(0);
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { duration } = scene.timeline;

  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    drawFrame(ctx, scene, {
      time: time.current,
      drawBackground: (context: Context2D) => {
        const video = clip.current;
        const image = poster.current;
        if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          const rect = coverRect(video.videoWidth, video.videoHeight);
          context.drawImage(video, rect.x, rect.y, rect.width, rect.height);
        } else if (image?.complete && image.naturalWidth > 0) {
          const rect = coverRect(image.naturalWidth, image.naturalHeight);
          context.drawImage(image, rect.x, rect.y, rect.width, rect.height);
        }
      },
    });
  }, [scene]);

  // Redraw the still frame whenever something visible changes.
  useEffect(() => {
    let current = true;
    draw();
    void loadSceneFonts(scene.captions).then(() => {
      if (current) draw();
    });
    return () => {
      current = false;
    };
  }, [draw, scene.captions]);

  const seek = useCallback(
    (to: number) => {
      const next = Math.min(Math.max(0, to), duration);
      time.current = next;
      if (audio.current && audioUrl) audio.current.currentTime = next;
      setClock(next);
      draw();
    },
    [audioUrl, draw, duration],
  );

  const pause = useCallback(() => {
    setPlaying(false);
    audio.current?.pause();
    clip.current?.pause();
  }, []);

  // A new voice has new timing, so start again from the beginning.
  const [loadedUrl, setLoadedUrl] = useState(audioUrl);
  if (loadedUrl !== audioUrl) {
    setLoadedUrl(audioUrl);
    setPlaying(false);
    setClock(0);
  }
  useEffect(() => {
    time.current = 0;
    clip.current?.pause();
  }, [audioUrl]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume / 100;
  }, [volume, audioUrl]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    let lastClock = 0;
    const tick = (now: number) => {
      time.current = audioUrl && audio.current ? audio.current.currentTime : time.current + (now - last) / 1000;
      last = now;
      if (now - lastClock > CLOCK_UPDATE_MS) {
        lastClock = now;
        setClock(time.current);
      }
      draw();
      if (time.current >= duration - 0.03 || audio.current?.ended) {
        pause();
        setClock(duration);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, audioUrl, draw, duration, pause]);

  const play = async () => {
    if (time.current >= duration - 0.05) seek(0);
    // The picture can run without the clip, so a refused clip is not an error.
    void clip.current?.play().catch(() => undefined);
    if (audioUrl && audio.current) {
      try {
        await audio.current.play();
      } catch {
        clip.current?.pause();
        return;
      }
    }
    setPlaying(true);
  };

  return (
    <div className="preview">
      <div className="stage">
        <video
          ref={clip}
          key={background.id}
          src={background.video}
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onLoadedData={() => {
            draw();
            if (playing) void clip.current?.play().catch(() => undefined);
          }}
        />
        <img ref={poster} key={background.poster} src={background.poster} alt="" onLoad={draw} />
        <canvas
          ref={canvas}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          role="img"
          aria-label={`Video preview on the ${background.name} background`}
        />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- captions are drawn on the canvas */}
        {audioUrl && <audio ref={audio} src={audioUrl} preload="auto" />}
      </div>
      <div className="transport">
        <button
          type="button"
          className="play"
          aria-label={playing ? 'Pause preview' : 'Play preview'}
          onClick={() => (playing ? pause() : void play())}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={Math.min(clock, duration)}
          aria-label="Preview position"
          aria-valuetext={`${formatDuration(clock)} of ${formatDuration(duration)}`}
          style={{ '--fill': `${(Math.min(clock, duration) / duration) * 100}%` }}
          onChange={(event) => seek(event.currentTarget.valueAsNumber)}
        />
        <span className="clock">{formatDuration(clock)} / {formatDuration(duration)}</span>
      </div>
    </div>
  );
}
