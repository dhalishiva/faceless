# Changelog

## [v1.3] 2026-12-28
- ADDED    Dark mode: follows the device, with a switch in the header (requested by user)
- ADDED    public/theme.js - sets the theme before the first paint, as a file because the CSP blocks inline scripts
- CHANGED  global.css - colours named by role, so both themes share one stylesheet

## [v1.2] 2026-12-28
- ADDED    public/backgrounds, src/config/backgrounds.json - ten more original loops, 14 in all (requested by user)
- CHANGED  global.css - smaller background tiles so 14 fit in two rows on a desktop
- ADDED    tests/backgrounds.test.ts - every clip and poster exists and stays light

## [v1.1] 2026-12-28
- ADDED    public/voices, src/config/voices.ts - 11 more voices, now 6 male and 6 female, Adam still the default (requested by user)
- ADDED    engine/thumbnail.ts, ThumbnailButton.tsx - download the opening card as a 1080x1920 JPEG (requested by user)
- CHANGED  Studio.tsx - length estimate follows each voice's own pace

## [phase-5] 2026-12-28
- ADDED    .github/workflows/ci.yml - lint, test, type-check, build and audit on every push
- ADDED    docs/DEPLOYMENT.md - hosting guide for the Vercel project (D-003)
- ADDED    Production deployment at storyloop-one.vercel.app; voice, preview and MP4 export checked there

## [phase-4] 2026-12-28
- SECURITY vercel.json - CSP, isolation, HSTS and related headers
- SECURITY src/config/model.ts - pinned revision and checksum for the voice model (D-008)
- ADDED    docs/SECURITY.md - review table

## [phase-2] 2026-12-28
- ADDED    src/features/studio/engine - text, voice, timing, pitch, captions, drawing and export (D-007, D-009, D-010)
- ADDED    src/features/studio/components - story, voice, background, caption, preview and output panels
- ADDED    public/backgrounds - four original loops (D-004, D-005)
- ADDED    src/pages - home, privacy, licences, 404
- ADDED    tests - 42 unit and component tests
- ADDED    LICENSE - GPL-3.0 (D-012, requested by user)

## [phase-1] 2026-12-28
- ADDED    docs/DECISIONS.md, docs/ARCHITECTURE.md, docs/PHASES.md - blueprint (requested by user)
