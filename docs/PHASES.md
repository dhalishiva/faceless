# Phases

| Phase | Scope | Status |
|---|---|---|
| 1 Blueprint | Decisions, architecture, plan | done |
| 2 App | Voice engine, studio, preview, export, loops, fallback pages, tests, README | done |
| 3 Backend | Not needed in v1 (D-002) | n/a |
| 4 Security review | docs/SECURITY.md, headers, dependency audit | done |
| 5 Hosting | Push, Vercel deploy, CI, docs/DEPLOYMENT.md, live check | in progress |

## Next ideas
- [ ] More voices (`src/config/voices.ts`)
- [ ] More backgrounds (`src/config/backgrounds.json`)
- [ ] Background music
- [ ] Custom domain storyloop.kriosity.in

## Risks
- Speed depends on the visitor's device; long stories are slow on phones.
- GPL-3.0 (D-012): selling a closed-source version would first need a different phoneme library.
- Vercel Hobby is non-commercial only: ads or affiliate links need Pro or another host.
- The voice model is served by Hugging Face. If it goes away, host the same file elsewhere and change `src/config/model.ts`.
