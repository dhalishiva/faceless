import {
  ALL_FORMATS,
  AudioSample,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  canEncodeAudio,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  VideoSampleSink,
  type VideoSample,
} from 'mediabunny';
import { applyGain, upsample2x } from './audio';
import { ExportError, FRAME_RATE, RESOLUTIONS, type ExportOptions } from './export-options';
import { coverRect, drawFrame, loadSceneFonts } from './scene';

const AUDIO_RATE = 48_000;
const AUDIO_BITRATE = 160_000;

/** Yields background frames forever, starting again at the end of the clip. */
async function* loopFrames(sink: VideoSampleSink): AsyncGenerator<VideoSample, void, unknown> {
  for (;;) {
    let any = false;
    for await (const sample of sink.samples()) {
      any = true;
      yield sample;
    }
    if (!any) throw new ExportError('background', 'The background clip has no frames');
  }
}

export async function exportVideo(options: ExportOptions): Promise<Blob> {
  const { scene, narration, background, range, part, onProgress, signal } = options;
  const { width, height, bitrate } = RESOLUTIONS[options.resolution];
  await loadSceneFonts(scene.captions);

  if (!(await canEncodeAudio('aac', { numberOfChannels: 1, sampleRate: AUDIO_RATE, bitrate: AUDIO_BITRATE }))) {
    // Some browsers have no AAC encoder of their own, so load one only for them.
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
  }

  const response = await fetch(background.video, { signal }).catch((error: unknown) => {
    if (signal.aborted) throw error;
    return null;
  });
  if (!response?.ok) throw new ExportError('background', 'The background clip did not load');
  const input = new Input({ source: new BlobSource(await response.blob()), formats: ALL_FORMATS });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new ExportError('unsupported', 'Canvas is not available');

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
  const sound = new AudioSampleSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
  output.addVideoTrack(video, { frameRate: FRAME_RATE });
  output.addAudioTrack(sound);

  let frames: AsyncGenerator<VideoSample, void, unknown> | null = null;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new ExportError('background', 'The background file has no video');
    frames = loopFrames(new VideoSampleSink(track));
    await output.start();

    const from = Math.round(range.start * narration.sampleRate);
    const to = Math.min(narration.audio.length, Math.round(range.end * narration.sampleRate));
    const audio = upsample2x(narration.audio.subarray(from, to));
    if (options.volume !== 100) applyGain(audio, options.volume / 100);

    const total = Math.max(1, Math.round((range.end - range.start) * FRAME_RATE));
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted();
      const next = await frames.next();
      if (next.done) break;
      const sample = next.value;
      const rect = coverRect(sample.displayWidth, sample.displayHeight);
      drawFrame(ctx, scene, {
        time: range.start + i / FRAME_RATE,
        part: { ...part, start: range.start },
        drawBackground: (context) => sample.draw(context, rect.x, rect.y, rect.width, rect.height),
      });
      sample.close();
      await video.add(i / FRAME_RATE, 1 / FRAME_RATE);

      // One second of sound for each second of picture keeps memory flat.
      if (i % FRAME_RATE === 0) {
        const start = (i / FRAME_RATE) * AUDIO_RATE;
        const data = audio.slice(start, start + AUDIO_RATE);
        if (data.length > 0) {
          const block = new AudioSample({
            data,
            format: 'f32',
            numberOfChannels: 1,
            sampleRate: AUDIO_RATE,
            timestamp: i / FRAME_RATE,
          });
          await sound.add(block);
          block.close();
        }
        onProgress(i / total);
      }
    }
    await output.finalize();
    onProgress(1);
  } catch (error) {
    if (output.state !== 'finalized' && output.state !== 'canceled') await output.cancel();
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    if (error instanceof ExportError) throw error;
    throw new ExportError('encoding', error instanceof Error ? error.message : String(error));
  } finally {
    await frames?.return();
    input.dispose();
  }

  const { buffer } = output.target;
  if (!buffer) throw new ExportError('encoding', 'The encoder produced no file');
  return new Blob([buffer], { type: 'video/mp4' });
}
