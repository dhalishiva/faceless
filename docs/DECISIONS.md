# Decisions

| ID | Date | Decision | Reason | Rejected | Status |
|---|---|---|---|---|---|
| D-001 | 2026-12-28 | Name: **StoryLoop by Kriosity** (repo stays `faceless`) | Avoids confusion with the existing product faceless.video | Faceless, ThreadReel | approved |
| D-002 | 2026-12-28 | **Frontend only** for v1, no backend, no accounts | Voice, captions and MP4 export all run in the browser; no per-video cost; stories stay on the device | Server rendering queue | approved |
| D-003 | 2026-12-28 | Host on **Vercel**, deployed from GitHub | User choice, account already connected | Cloudflare Pages (no bandwidth cap, commercial use allowed on free) | approved |
| D-004 | 2026-12-28 | Backgrounds are a **small curated library of loop videos**; no user upload in v1 | User choice | Upload only | approved |
| D-005 | 2026-12-28 | Launch loops are original renders; every clip needs a licence entry in the manifest | The parkour preview clip has no known licence to redistribute | Shipping the parkour clip | approved |
| D-006 | 2026-12-28 | Vite + React + TypeScript (strict), plain CSS design tokens | Static app centred on workers, WASM and canvas; no server features needed | Next.js | approved |
| D-007 | 2026-12-28 | Voice: **Kokoro 82M** via onnxruntime-web in a Web Worker, Adam first | Free, Apache-2.0 weights, same voice already used for Shorts | Paid TTS APIs (cost and secret keys, need a backend) | approved |
| D-008 | 2026-12-28 | Model file is fetched from Hugging Face and cached in the browser | About 90 MB per new visitor would use up Vercel's 100 GB a month at roughly 1,100 visitors | Hosting the model on Vercel | approved |
| D-009 | 2026-12-28 | Pitch is time-domain processing after synthesis (duration unchanged) | Kokoro has speed but no pitch control | soundtouchjs (LGPL) | approved |
| D-010 | 2026-12-28 | Export with WebCodecs + Mediabunny: 1080x1920, 30 fps, H.264 + AAC MP4 | Hardware encoding in the browser, no upload | ffmpeg.wasm (slow, large), MediaRecorder (real time only) | approved |
| D-011 | 2026-12-28 | Optional author/community credit on the title card | Reddit stories belong to their authors | No credit field | approved |
| D-012 | 2026-12-28 | Licence: **GPL-3.0-or-later**, public repository | The phoneme library contains GPL-3.0 code; user choice | Decide later | approved |
| D-013 | 2026-12-28 | Export runs on the main thread, not in a worker | Encoding is already off-thread in WebCodecs, and page fonts are available without reloading them | Export worker | approved |
| D-014 | 2026-12-28 | AAC encoder is loaded only when the browser lacks one | Keeps the page light for everyone else | Always bundling it | approved |
| D-015 | 2026-12-28 | No offline page; a banner appears when the connection drops | The page keeps working offline once open, so a separate page would hide the draft | Offline page | approved |
| D-016 | 2026-12-28 | Offer 12 voices: the better-graded Kokoro English ones, plus Adam (default) and Onyx for a very deep read | User asked for at least 5 male and 5 female | Shipping all 28 English voices, many graded D by the model's authors | approved |
| D-017 | 2026-12-28 | Thumbnail uses a chosen moment per background, not frame one | Matches the user's reference image; the first frame of Block run is off-centre | First frame | approved |
| D-018 | 2026-12-28 | Dark mode follows the device until the visitor uses the switch; videos and thumbnails look the same in both | Visitors expect their device setting; exports must not depend on site theme | Dark only, or a three-way menu | approved |
