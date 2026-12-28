# Architecture

StoryLoop is a static site. Everything after page load happens on the visitor's device.

    headline + story
      -> text cleanup + split into sentences
      -> TTS worker (phonemes -> Kokoro -> audio + word timings)
      -> pitch, volume, pauses
      -> caption groups
      -> canvas renderer  -> live preview
                          -> WebCodecs export -> MP4 download

One renderer draws both the preview and the export, so they always match.

## Pages
- `/` studio (create, preview, export) with a short how-it-works and FAQ
- `/privacy`, `/licences`
- Fallbacks: 404, error boundary, route error, offline banner, unsupported-browser notice

## Component tree

    App
    |-- Frontend
    |   |-- Layout (Header, Footer)
    |   |-- Studio
    |   |   |-- StoryPanel (headline, story, credit, length estimate)
    |   |   |-- VoicePanel (voice, speed, pitch, pause, volume, sample)
    |   |   |-- BackgroundPanel (loop library)
    |   |   |-- CaptionPanel (font, colour, size, position, words shown)
    |   |   |-- PreviewPlayer (canvas, play, seek)
    |   |   |-- OutputPanel (progress, cancel, split for Shorts, download)
    |   |   `-- ThumbnailButton (opening card as JPEG)
    |   |-- Pages (Privacy, Licences)
    |   `-- Fallback (NotFoundPage, ErrorBoundary, RouteError)
    |-- Engine
    |   |-- text (clean, split, number words)
    |   |-- tts (worker, phonemes, word alignment)
    |   |-- audio (pitch, mix)
    |   |-- captions (grouping)
    |   |-- render (canvas scene)
    |   `-- export (WebCodecs, Mediabunny)
    |-- Backend: none in v1
    `-- Data
        |-- backgrounds.json, voices.ts (add a clip or voice = add one entry)
        `-- browser storage (settings and draft, this device only)

```mermaid
graph TD
  Home --> Studio
  Studio --> StoryPanel & VoicePanel & BackgroundPanel & CaptionPanel & PreviewPlayer & OutputPanel
  Studio --> useProject & useNarration & useVideoExport
  useProject --> Storage[(Browser storage)]
  useNarration --> Narrator --> Worker[tts.worker]
  Worker --> phonemes & align & audio & timing & modelStore[model-store]
  modelStore --> HF[(Hugging Face model)]
  timing --> scene
  captions --> scene
  backgrounds[(backgrounds.json)] --> BackgroundPanel & PreviewPlayer
  PreviewPlayer --> scene
  Studio --> ThumbnailButton --> thumbnail --> scene
  useVideoExport --> exportVideo[export-video] --> scene
```

## Browser support
MP4 export needs WebCodecs. Unsupported browsers get a clear message before they start, not a failure at the end.

## Environment variables
None. There are no secrets in v1.

## When a backend becomes necessary
Accounts, saved projects, auto-posting, AI story writing, paid plans, or fast rendering for weak phones.
Supabase (auth, database) plus a render worker would slot in behind the existing engine interfaces.
