# Security review

Design-level review of the v1 code, 2026-12-28. Not a penetration test.

| Check | Status | Evidence | Notes |
|---|---|---|---|
| No secrets in code or bundle | pass | `.env.example`, `src/config/` | v1 has no secrets at all |
| Input validation | pass | `project.ts`, `config/backgrounds.ts` | Saved drafts and the background manifest are parsed with Zod |
| XSS | pass | all components | React escaping only, no raw HTML; story text is drawn on a canvas |
| Injection in downloads | pass | `engine/file-name.ts` | File names reduced to a-z, 0-9 and hyphens |
| Content-Security-Policy | pass | `vercel.json` | Own files plus Hugging Face. `wasm-unsafe-eval` and blob workers are needed by the speech runtime; inline styles are allowed for slider fills |
| HSTS, nosniff, framing, referrer, permissions | pass | `vercel.json` | Framing is denied |
| Cross-origin isolation | pass | `vercel.json` | COOP and COEP on, which also enables multi-threading |
| Integrity of the downloaded model | pass | `config/model.ts`, `engine/model-store.ts` | Pinned revision, SHA-256 checked before use |
| Privacy of stories | pass | `useProject.ts` | Kept in this browser only; no analytics |
| Error messages | pass | `OutputPanel.tsx`, `ErrorBoundary.tsx` | Plain messages; technical detail goes to the console |
| Resource limits | pass | `project.ts`, `tts.worker.ts` | Story capped at 20,000 characters, speech cache bounded |
| Dependencies | pass | `package-lock.json`, CI | `npm audit` reported 0 known issues on the review date; versions are locked |
| Auth, CSRF, CORS, SQL, IDOR, uploads, rate limits | n/a | - | No backend, accounts or uploads in v1 |

## To revisit
- If a backend is added, this review must be repeated for it.
- If ads or analytics are added, the CSP and the privacy page both need changes.
