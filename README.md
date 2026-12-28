# StoryLoop

Free, browser-only maker of faceless story videos. Paste a headline and a story, pick a voice and a background, and download a captioned 1080x1920 MP4. No backend, no accounts, no watermark.

**Live:** https://storyloop-one.vercel.app

By [Kriosity](https://kriosity.in). Licensed under GPL-3.0-or-later.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev       # http://localhost:5173
npm run check     # lint, tests, type-check and production build
npm run preview   # serves dist/ with the production security headers
```

No environment variables are required. `.env.example` lists the optional ones.

Use `npm run build && npm run preview` when judging voice speed: the dev server does not send the headers that allow multi-threading.

## Common changes

**Add a background**
1. Put a vertical MP4 (H.264, 30 fps, 9:16, ideally under 6 MB, first and last frame matching) in `public/backgrounds/`.
2. Add a 360x640 JPG of it: `ffmpeg -ss 2 -i clip.mp4 -frames:v 1 -vf scale=360:640 clip.jpg`
3. Add one entry to `src/config/backgrounds.json`. `credit` and `licence` are required; `thumbnailAt` is the second used for the thumbnail (0 if left out). Only add clips you have the right to share with every visitor.

**Add a voice**
1. Copy the voice's `.bin` file into `public/voices/`. They come in the `kokoro-js` npm package and on the [Kokoro model page](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/main/voices).
2. Add one entry to `src/config/voices.ts`, with its gender (which sets its group in the list) and pace compared with Adam. American and British English work today.

**Add a caption font or colour**: `src/config/captions.ts`, plus the font import in `src/main.tsx`.

## How it works

| Step | Code |
|---|---|
| Clean the pasted text, split it into chunks | `engine/text.ts`, `engine/spoken-form.ts` |
| Text to phonemes to speech, in a worker | `engine/phonemes.ts`, `engine/tts.worker.ts` |
| Match audio time to written words | `engine/align.ts`, `engine/timing.ts` |
| Pitch, loudness, WAV | `engine/audio.ts` |
| Draw a frame (preview and export share it) | `engine/scene.ts`, `engine/captions.ts` |
| Encode the MP4 | `engine/export-video.ts` |
| Make the thumbnail | `engine/thumbnail.ts` |

All paths are under `src/features/studio/`. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Folder map

```
public/            backgrounds, voices, icons
src/app/           router and route errors
src/config/        voices, backgrounds, caption styles, model address
src/features/studio/
  engine/          no React: text, voice, timing, drawing, export
  hooks/           draft, voice and export state
  components/      panels, preview, output
src/pages/         home, privacy, licences, 404
src/shared/        layout, slider, error boundary, helpers
tests/             unit and component tests
docs/              decisions, architecture, phases, security, deployment
```

## Limits

- Speed depends on the visitor's device. Long stories are slow on phones.
- MP4 export needs a browser with an H.264 encoder: current Chrome, Edge or Safari. Firefox for Android cannot export.
- English only for now.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| Voice download fails | huggingface.co is blocked or offline. Check the network; the file is retried on the next click. |
| "The voice file arrived damaged" | The checksum did not match. If you changed the model address, update `sha256` in `src/config/model.ts`. |
| Voice is very slow | `crossOriginIsolated` is false, so only one thread is used. Check that the COOP and COEP headers from `vercel.json` are being sent. |
| A new image, font or script from another site is blocked | The Content-Security-Policy in `vercel.json` only allows our own files and Hugging Face. |

## Docs

[Decisions](docs/DECISIONS.md) · [Architecture](docs/ARCHITECTURE.md) · [Phases](docs/PHASES.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Changelog](CHANGELOG.md)
