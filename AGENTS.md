# PulseGrid — Agent Instructions

## UI Tasks

All UI work must follow **docs/DESIGN.md** as the source of truth. Before starting any UI task, read it first. Key rules summarized here:

- Dark theme by default, CSS variables, no glows/neon/gradients/scanlines/particles.
- Color tokens: bg #0B0D12, surface #11141B, border #232834, accent #38BDF8, status colors.
- Inter for everything; JetBrains Mono only for URLs/IDs/code/numbers. Remove Syne.
- lucide-react icons only (16/18/20px, strokeWidth 1.75). **Zero emoji anywhere user-visible.**
- Run `npm run lint:emoji` in CI — it scans `src/` and `functions/src/` for emoji characters.
- Status system: Operational, Degraded, Down, Paused, Pending. No raw enum strings with underscores.
- No data → em dash, never "0.0%" in green. Format dates with Intl.DateTimeFormat. Never "Invalid Date".
- Layout: Desktop ≥1024px has fixed 240px left sidebar; mobile <768px has slide-in drawer. Tables become stacked rows on mobile.
- Motion: 150ms hover/focus, 200-250ms enter, cubic-bezier(0.2, 0.8, 0.2, 1), opacity/transform only. Delete `* { transition: all }`.
- WCAG AA contrast, 2px focus ring, 44px touch targets, modals trap focus / close on Esc / lock scroll.

## Code Conventions

- Frontend: `app.jsx` has been restructured into `src/` (see docs/STATUS.md for file layout).
- Build: `npm run build` runs esbuild (JS) + tailwindcss CLI (CSS). `vercel.json` buildCommand matches.
- Tests: `npm run test:unit` runs the unit suite under `functions/test/`.
- CI: `.github/workflows/ci.yml` runs build + test:unit on push/PR.

## Secrets

- Never commit `FIREBASE_SERVICE_ACCOUNT` or `RESEND_API_KEY`. They live only in Vercel env vars and GitHub repo secrets.
- The Firebase web API key in `firebaseConfig` is public client config — not a secret.
