# PulseGrid

API uptime monitoring SaaS. PulseGrid checks your monitors on a schedule (server-side, via Cloud Functions / GitHub Actions — no browser required) and alerts you by email, Slack, or Discord when something goes down.

## What changed vs. the old README (`START.md`)

The previous `START.md` described a PostgreSQL/Express backend (`backend/`) that does not exist in this repo. PulseGrid actually runs on **Firebase Firestore + Cloud Functions** (free Spark plan) with a vanilla JS/React frontend. No PostgreSQL, no `backend/`, and no `DATABASE_URL`/`JWT_SECRET` are needed.

## Tech stack

- **Frontend:** React 18 + Tailwind (compiled once with esbuild into `dist/app.js`, production React loaded from CDN).
- **Backend:** Firebase Cloud Functions (`functions/`) — Admin SDK, bypasses security rules.
- **Database:** Firebase Firestore (`firestore.rules`).
- **Scheduling:** GitHub Actions cron (`*/5 * * * *`) via `scripts/run-scheduled-checks.js` (no Firebase Blaze required).
- **Email:** Resend (`RESEND_API_KEY`).
- **Android:** A Capacitor/Android wrapper exists (`android/`, `capacitor.config.json`) and is built by `.github/workflows/android.yml` — the Capacitor dependencies are kept because that workflow builds the APK.

## Required secrets / env vars

These must be set (never committed):

| Secret | Where | Notes |
|--------|-------|-------|
| `FIREBASE_SERVICE_ACCOUNT` | Vercel env vars + GitHub repo secrets | Full JSON service-account key (Admin SDK). |
| `RESEND_API_KEY` | Vercel env vars + GitHub repo secrets | Rotated Resend key used for alert + report emails. |

Firebase web config (`apiKey`, `projectId`, …) in `app.jsx` is public client config, not a secret.

## Local development

```bash
# 1. Install dependencies (includes esbuild)
npm install

# 2. Build the frontend (esbuild bundles + minifies app.jsx -> dist/app.js)
npm run build

# 3. Start the local frontend server
node server.js        # http://localhost:3000
```

`server.js` serves `index.html` and static assets (including `dist/app.js`) and falls back to `index.html` for SPA routes such as `/status/<slug>`.

The Cloud Functions backend (`functions/`) is deployed separately to Firebase/Vercel and is not run by `server.js`.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run build` | esbuild bundle + minify `app.jsx` → `dist/app.js` (production React from CDN). |
| `npm run dev` | `npx serve . -l 3000` (static file server). |
| `npm run test:unit` | Unit suite under `functions/test/`. |
| `npm run test:rules` | Firestore rules tests (requires the Firebase emulator). |

## Deployment

**Vercel** (frontend + `/api/monitor` serverless function):
- Connect the repo; Vercel runs `npm install` then `npm run build`.
- `vercel.json` routes `/api/monitor` → `api/monitor.js` and `/status/*` → the SPA shell.
- Add `FIREBASE_SERVICE_ACCOUNT` and `RESEND_API_KEY` in Vercel → Settings → Environment Variables.

**GitHub Actions** (scheduled checks, runs on the free Spark plan):
- `.github/workflows/monitor.yml` runs `scripts/run-scheduled-checks.js` every 5 minutes + `workflow_dispatch`.
- Add the same two secrets to GitHub → Settings → Secrets and variables → Actions.
- `.github/workflows/ci.yml` runs `npm run build` + `npm run test:unit` on every push/PR.
- `.github/workflows/android.yml` builds the Android APK on push to `main`.

## Project structure

```
PulseGrid/
├── index.html              # SPA shell (loads /dist/app.js)
├── dist/app.js             # Built/minified frontend (esbuild)
├── app.jsx                 # React source (JSX, compiled by esbuild)
├── styles.css
├── server.js               # Local dev server (port 3000)
├── vercel.json             # Vercel build + routes
├── package.json            # scripts + esbuild devDependency
├── firestore.rules         # Firestore security rules
├── functions/              # Cloud Functions engine (untouched entry: functions/index.js)
├── scripts/
│   └── run-scheduled-checks.js   # GitHub Actions scheduled checks
├── .github/workflows/
│   ├── ci.yml              # build + unit tests on push/PR
│   ├── monitor.yml         # scheduled checks every 5 min
│   └── android.yml         # Android APK build
├── android/                # Capacitor/Android wrapper (built by android.yml)
└── README.md               # this file
```

## Notes

- `functions/index.js` is intentionally untouched so the project can switch back to Firebase Blaze later.
- PWA files (`manifest.json`, `sw.js`) were removed: they were never registered and the service worker cached fetch responses (including API responses), which is unsafe for a monitoring dashboard.
- GitHub disables scheduled (`cron`) workflows after 60 days without repo activity; push a commit or run `workflow_dispatch` to re-enable.
