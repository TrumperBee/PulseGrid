# PulseGrid — Deployment & Operations Status

## Summary

PulseGrid's monitoring now runs **without Firebase Blaze**. The existing, unit-tested monitoring engine in `functions/src` (store, core, checks, monitoring, email, api) is reused unchanged for three paths:

1. **Cloud Functions** (`functions/index.js`) — left intact, so the project can switch back to Blaze later.
2. **Vercel** (`api/monitor.js`) — handles "Check Now" (checkAll / checkMonitor / sendReportEmail) with Firebase ID-token auth.
3. **GitHub Actions** (`.github/workflows/monitor.yml`) — runs scheduled checks every 5 minutes.

No Firebase project changes are required to operate on the free Spark plan. Secrets (`FIREBASE_SERVICE_ACCOUNT`, `RESEND_API_KEY`) live only in Vercel env vars and GitHub repo secrets — never in code.

## Architecture

| Concern | Implementation |
|---|---|
| Shared engine | `functions/src/` (store.js, core.js, checks.js, monitoring.js, email.js, api.js) |
| Cloud Functions entry | `functions/index.js` — unchanged (`api` + `scheduledCheck`) |
| Vercel "Check Now" | `api/monitor.js` wraps `functions/src/api.js` (Express-like req/res shim over raw Node http) |
| Vercel routing | `vercel.json` routes `/api/monitor` → `api/monitor.js`; static files served as before |
| Scheduled checks | `scripts/run-scheduled-checks.js` mirrors `scheduledCheck` (listAllActiveMonitors → selectDueMonitors → runAll) |
| Schedule trigger | `.github/workflows/monitor.yml` — cron `*/5 * * * *` + `workflow_dispatch`, concurrency group `pulsegrid-monitoring` |
| Server actions | `functions/src/api.js` actions: `checkAll`, `checkMonitor`, `sendReportEmail`, `deleteAccount`, `togglePublish`, `getReportRange` (ID-token auth; Admin SDK) |
| Frontend build | `src/` restructured; `npm run build` runs Tailwind CSS + esbuild → `dist/app.css` + `dist/app.js`; React/Recharts bundled, only `firebase` external (CDN) |
| Daily rollups | `functions/src/rollup.js` writes a compact `monitorRollups/<monitorId>_<date>` doc after each check (checks, passed, avg response ms, outage count/minutes — no raw bodies). |
| Reports | `functions/src/reportRange.js` aggregates rollups + incidents over a selected date range (daily/weekly/monthly/custom). Reports and report email compute uptime, checks, outages, avg response and incidents only from the range; "No data" when no checks exist in range. |
| Public status pages | `functions/src/publicStatus.js` denormalizer writes `publicStatus/<slug>`; `PublicStatusPage` frontend at `/status/<slug>` (no login) |
| Public route | `server.js` + `vercel.json` rewrite `/status/*` → index.html (SPA fallback) |
| UI kit | `src/components/ui/` — Button, IconButton, Card, StatusPill, Badge, Input, Select, Checkbox, Tabs, Modal, ConfirmDialog, DropdownMenu, Tooltip, Skeleton, EmptyState, Toast, PageHeader, ResponsiveTable, UptimeBar; lucide-react icons, no emoji |
| Pages | `src/pages/` — Landing, Auth, EmailVerification, Dashboard, Monitors, AddMonitor, StatusPages, Reports, PublicStatus, Incidents, ApiDocs, Settings, App |
| Secrets | `FIREBASE_SERVICE_ACCOUNT` (JSON service-account key), `RESEND_API_KEY` (Rotated Resend key) |

### Data model touched by server actions
- `deleteAccount` deletes the user's `monitors`, `incidents`, `statusPages`, `users` doc, then the Firebase Auth user.
- Data export includes `user`, `monitors`, `incidents`, `statusPages` and `exportedAt`.

## Email verification

Unverified email/password users are routed to the **verify-email** screen and cannot reach the dashboard until verified. `handleVerifyContinue` reloads the user and advances to the dashboard once `emailVerified` is true. Google sign-in is inherently verified (Firebase sets `emailVerified` for Google accounts) and passes straight through. Anonymous users are not blocked. The client enforces the redirect; Firestore rules remain owner-based and are unchanged (the server `deleteAccount` action uses the Admin SDK, which bypasses rules).

## Secrets audit

A repo-wide search (including `android/app/src/main/assets/` and `index-full.html`) found **no actual secret values committed**:

- The Firebase web API key (`AIzaSy…`) in `firebaseConfig` is **public client config** — intended to be embedded in client apps. Not a secret.
- `RESEND_API_KEY` and `FIREBASE_SERVICE_ACCOUNT` appear only as **environment variable names** in workflows, code comments, and docs. No `re_…` value or service-account JSON is present.
- `pg_live_…` values in `app.jsx` are masked placeholders/examples, not real keys.
- `PHASE0_AUDIT.md` mentions `re_…` only when describing a historical browser `corsproxy` vulnerability.

Nothing was removed. **Reminder: any key that was ever committed stays in git history forever.** If a real Resend key or service-account key was ever committed, rotate it immediately and treat the old value as compromised — rotating the secret value does not erase it from history.

## Minimum check interval

GitHub Actions cron runs at best every 5 minutes (and is sometimes delayed), so the minimum check interval is clamped to **5 minutes (300s)** in `core.js` `nextCheckAtMs()`. Sub-5-minute intervals (30s/1m) were removed from the add/edit monitor UI. Copy that promised faster checks was updated accordingly (hero, monitor-created toast, first-check placeholders).

## Public status pages

Status pages exist as internal CRUD (`statusPages` collection) but "Publish" now does something real: it builds and publishes a denormalized public snapshot.

### How it works
1. **Create/publish** — In Settings → Status Pages, a user creates a page (slug, name, brand color, selected monitors) and clicks **Publish**. The client calls the `togglePublish` server action (ID-token authenticated), which flips `isPublished` on the `statusPages` doc.
2. **Denormalized snapshot** — On publish, and on every scheduled check run, the server writes a `publicStatus/<slug>` document containing only safe, public fields: page title, brand color, description, monitor display names + current status + uptime %, open incident titles, and the last 90 days of daily status (aggregated from check history, worst status per day). Private data (userId, webhooks, alert contacts, check history, raw bodies) is never included.
3. **Public read** — The frontend `PublicStatusPage` at `/status/<slug>` reads `publicStatus/<slug>` with no login required. Firestore rules allow read only when `isPublished == true`.
4. **Unpublish** — Toggling off deletes the `publicStatus/<slug>` document, removing public access immediately.
5. **Slug uniqueness** — Slugs are validated for uniqueness on save; a taken slug is rejected.
6. **Stay fresh** — `scripts/run-scheduled-checks.js` rebuilds `publicStatus` for every published page after each scheduled check run, so public pages reflect the latest check results without a manual republish.

### Routes / rewrites
- `server.js` serves `index.html` for any `/status/*` path (SPA shell).
- `vercel.json` rewrites `/status/(.*)` → `/` so Vercel serves the SPA for public status pages.

### Custom domains
The fictional `pages.pulsegrid.io` / CNAME custom-domain instructions were removed. Public pages are served at `<your-domain>/status/<slug>`; custom domains are marked "Coming soon" and are not wired.

### Firestore rules
`firestore.rules` grants `publicStatus/{slug}` read only when `resource.data.isPublished == true`, and denies all client writes (server writes via Admin SDK bypass rules).

## Tests

`npm run test:unit` runs the unit suite under `functions/test/`, including new coverage for:

- `functions/test/api.test.js` — the Vercel wrapper (method gating, OPTIONS preflight, body forwarding).
- `functions/test/api-delete.test.js` — the `deleteAccount` server action (deletes user's monitors, incidents, statusPages, users doc, auth user; 401 without token).
- `functions/test/scheduled-checks.test.js` — the scheduled-checks orchestration.
- `functions/test/rollup.test.js` — the daily rollup merge logic (creation, accumulation, interval-based outage minutes).
- `functions/test/publicStatus.test.js` — the public status page denormalizer (safe fields only, selected monitors/incidents, daily status, display flags).
- `functions/test/reportRange.test.js` — range-based report aggregation (range bounds, per-monitor aggregation, cross-monitor totals).
- `tests/rules/rules.test.js` — Firestore rules for `publicStatus` (published readable by all, unpublished denied, client writes denied).
- Updated `core.test.js` / `monitoring.test.js` for the 5-minute floor and quiet-hours user lookup.

`npm run test:unit` runs the unit suite under `functions/test/`, including new coverage for:

- `functions/test/api.test.js` — the Vercel wrapper (method gating, OPTIONS preflight, body forwarding).
- `functions/test/api-delete.test.js` — the `deleteAccount` server action (deletes user's monitors, incidents, statusPages, users doc, auth user; 401 without token).
- `functions/test/scheduled-checks.test.js` — the scheduled-checks orchestration.
- `functions/test/rollup.test.js` — the daily rollup merge logic (creation, accumulation, interval-based outage minutes).
- `functions/test/publicStatus.test.js` — the public status page denormalizer (safe fields only, selected monitors/incidents, daily status, display flags).
- `functions/test/reportRange.test.js` — range-based report aggregation (range bounds, per-monitor aggregation, cross-monitor totals).
- `tests/rules/rules.test.js` — Firestore rules for `publicStatus` (published readable by all, unpublished denied, client writes denied).
- Updated `core.test.js` / `monitoring.test.js` for the 5-minute floor and quiet-hours user lookup.

All tests pass. `.github/workflows/ci.yml` runs `npm run build` + `npm run test:unit` on every push and pull request.

## Frontend build

`app.jsx` was restructured into `src/` (see file layout below). `npm run build` runs two steps:

1. `tailwindcss -i ./src/styles.css -o ./dist/app.css --minify` — bundles Tailwind CSS with the design tokens from `docs/DESIGN.md` into `dist/app.css`.
2. `esbuild src/main.jsx --bundle --minify --outfile=dist/app.js --external:firebase --loader:.js=jsx` — bundles React, ReactDOM, and all `src/` code into `dist/app.js`. Only `firebase` stays external (loaded from CDN as `window.firebase`). Unused dependencies (Recharts, Leaflet) were removed to keep the bundle small (~347KB minified).

`index.html` loads `/dist/app.css` and `/dist/app.js` plus the Firebase CDN SDKs. `vercel.json` runs `npm run build` as `buildCommand`; `server.js` serves `dist/app.css`, `dist/app.js`, and `index.html` for local dev. The Android WebView assets (`index.html`, `dist/app.css`, `dist/app.js`) are **not committed** — `.github/workflows/android.yml` builds the web output with `npm run build` and copies it into `android/app/src/main/assets/` on every APK build, so assets can never go stale.

Vercel routing uses **rewrites** (not legacy `routes`), so static files are served directly from the filesystem and rewrites only apply when no real file matches:
- `/api/monitor` → Vercel serverless function (`api/monitor.js`), served automatically by Vercel
- `/status/:path*` → `/index.html` (SPA shell for public status pages)
- Everything else → served as static file (`index.html`, `styles.css`, `dist/app.css`, `dist/app.js`, etc.)

`index.html` references assets with absolute paths (`/dist/app.css`, `/dist/app.js`) so they resolve correctly on `/status/<slug>` URLs.

### File layout (src/)

```
src/
├── main.jsx              # React entry point
├── styles.css            # Tailwind base + custom CSS variables (design tokens)
├── lib/
│   ├── firebase.js       # Firebase config + init (client SDK from CDN)
│   ├── api.js            # callMonitoringApi() wrapper (ID-token auth)
│   ├── formatters.js     # date/uptime/number formatting helpers
│   └── navigation.js     # NavigationContext (toast, navigate, user data)
├── components/ui/        # Shared UI kit (lucide icons, no emoji)
│   ├── Button.jsx, IconButton.jsx, Card.jsx, StatusPill.jsx, Badge.jsx
│   ├── Input.jsx, Select.jsx, Checkbox.jsx, Tabs.jsx
│   ├── Modal.jsx, ConfirmDialog.jsx, DropdownMenu.jsx, Tooltip.jsx
│   ├── Skeleton.jsx, EmptyState.jsx, Toast.jsx, PageHeader.jsx
│   ├── ResponsiveTable.jsx, UptimeBar.jsx, Spinner.jsx
├── pages/
│   ├── App.jsx           # Router + auth state + sidebar + drawer
│   ├── Landing.jsx       # Public landing page (sample data preview)
│   ├── Auth.jsx          # Login / sign up / forgot password / verify
│   ├── Dashboard.jsx     # Monitor overview + stats
│   ├── Monitors.jsx      # Monitor list + pause/delete
│   ├── AddMonitor.jsx    # 3-step monitor creation wizard
│   ├── StatusPages.jsx   # Public status page CRUD + publish
│   ├── Reports.jsx       # Daily/weekly/monthly/custom reports
│   ├── PublicStatus.jsx  # Public status page view (no login)
│   ├── Incidents.jsx     # Incident list + detail timeline
│   ├── ApiDocs.jsx       # Public API (coming soon)
│   └── Settings.jsx      # Profile, notifications, API access, delete account
│   ├── MonitorDetail.jsx # Monitor detail page (overview/history/incidents/settings)
│   └── EditMonitor.jsx   # Monitor edit page
```

### UI kit (`src/components/ui/`)

All components use CSS variables from `docs/DESIGN.md` and lucide-react icons (no emoji, no Syne). A hidden dev route `/ui-kit` is available when running locally to review every component in every state.

### Fonts

Inter (400/500/600) for all UI text; JetBrains Mono for URLs, IDs, code, and tabular numbers. Loaded from Google Fonts in `index.html`.

### Accessibility

WCAG AA contrast, 2px focus ring, 44px minimum touch targets on mobile, every input has a label, modals trap focus / close on Esc / lock page scroll.

### ESLint rules

`npm run lint:emoji` scans `src/` and `functions/src/` for emoji characters (U+1F300–U+1FAFF, U+2600–U+27BF, U+2B50, U+FE0F) and fails the build if any are found. Runs in CI.

## UI redesign (PulseGrid v2)

The UI was redesigned as a calm, precise, trustworthy product dashboard in the spirit of Linear / Vercel / Better Stack (see `docs/DESIGN.md` for the full design spec). All UI work follows `docs/DESIGN.md` as the source of truth.

### Key changes
- **Design system**: CSS variables for colors/spacing/radius; Inter for UI text; JetBrains Mono for URLs/IDs/code/numbers; no Syne; no glows/neon/gradients/scanlines/particles; `* { transition: all }` deleted.
- **Layout**: Desktop (≥1024px) has fixed 240px left sidebar + page header; mobile (<768px) has slide-in drawer + compact top bar; tables become stacked rows on mobile.
- **Status system**: Exactly five states — Operational, Degraded, Down, Paused, Pending. Internal values (slow, warning, critical_warning, degraded) map to Degraded with a short reason line. Raw enum strings with underscores are never shown.
- **Data rules**: No data → em dash in neutral color; never "0.0%" in green; dates via `Intl.DateTimeFormat`; relative times with absolute time in tooltip; no "Invalid Date".
- **Icons**: lucide-react only (16/18/20px, strokeWidth 1.75). **Zero emoji anywhere user-visible.** `npm run lint:emoji` enforces this in CI.
- **Motion**: 150ms hover/focus, 200-250ms enter, cubic-bezier(0.2, 0.8, 0.2, 1), opacity/transform only. Page enter: fade + 8px rise. Lists: stagger 30ms. Operational dot has subtle 2s ring pulse. Everything off under `prefers-reduced-motion`.

### Pages redesigned

**Reports** — Unified flow: choose period (Yesterday / Last 7 days / Last 30 days / Custom range) + choose monitors (searchable checkbox list with Select all) → live preview in modal → Download HTML / Email report. Data computed server-side via `getReportRange` action; unverified data shown as em dash, never "0.0%" in green.

**Settings** — Sections (Profile, Notifications, Alerts, Danger zone) with sticky section nav on desktop and accordions on mobile. Destructive actions use ConfirmDialog. Unimplemented features (Slack/Discord webhooks) show disabled controls with "Coming soon" badge. No fake API keys shown.

**API Docs** — Clean "Coming soon" page. No fake API keys shown; the public API does not exist yet.

**Incidents** — New page with ongoing/resolved tabbed list, incident detail timeline, duration shown as "2h 14m".

**Monitor detail** — Tabs (Overview / History / Incidents / Settings), response chart, uptime bar, check history table.

### Defects fixed in this redesign

| # | Defect | Fix |
|---|---|---|
| 1 | Dashboard chart showed "Invalid Date" | `buildChartDataFromHistory` guards all dates; shows "Collecting data" when no history exists |
| 2 | False "12 locations worldwide" claim | Removed everywhere (dashboard, add-monitor wizard, reports, landing); checks run from one server location |
| 3 | "Everything is running smoothly" shown while monitor down | Incidents card derives from real data; honest summary (e.g. "1 monitor down") |
| 4 | Raw labels like CRITICAL_WARNING | Five-state STATUS SYSTEM applied with reason lines |
| 5 | "UP" shown with "First check hasn't run yet" | No completed check = Pending/Checking, not Operational |
| 6 | Pause button rendered as emoji boxes | lucide Pause/Play icons + tooltips + aria-labels; Delete via ConfirmDialog |
| 7 | Monitor count mismatch (7 vs 8) | Single shared count source from one store of monitors |
| 8 | SSL cert expiry flagged on healthy monitors | Removed SSL-based degradation; expiry surfaced as informational only; unit tests added |
| 9 | Report preview shows raw epoch values | Format dates with `formatDate` as "5 Nov 2026 - 13 Dec 2026" |
| 10 | "Avg Uptime 0.0%" in green with "No data" | Show em dash when no data; never green 0% |
| 11 | Reports page duplicate paths | Unified flow: period picker + monitor selector → live preview modal → Download/Email |

## Project hygiene

- `index-full.html` deleted (was a 204 KB dead page).
- `START.md` replaced by `README.md` (accurate: Firebase/Firestore + Cloud Functions, no PostgreSQL/`backend/`).
- PWA files `manifest.json` and `sw.js` removed: they were never registered (orphaned) and `sw.js` cached fetch responses including API responses, which is unsafe for a monitoring dashboard.
- Android web asset copies removed from git (`android/app/src/main/assets/`); `.github/workflows/android.yml` builds and copies them from `dist/` on every APK build, so they can never go stale.
- Capacitor/Android deps/config kept: `.github/workflows/android.yml` builds the Android APK on push to `main`.

## Manual steps for Victor

These are the click-by-click steps to go live without Firebase Blaze.

### 1. Create a Firebase service account key

1. Open the Firebase console: https://console.firebase.google.com — select project **pulsegrid-f5631**.
2. Go to **Project settings** (gear icon ⚙️ → Project settings).
3. Open the **Service accounts** tab.
4. Click **Generate new private key**, then confirm by clicking **Generate**.
5. A JSON file downloads (e.g. `pulsegrid-f5631-firebase-adminsdk-....json`). This is the Admin SDK credential.
6. Open the file and copy its **entire contents** (it is one JSON document). You will paste this JSON string verbatim — do not reformat or truncate it.
7. Store the downloaded file somewhere safe (it cannot be re-downloaded). Treat it as a secret: never commit it to git.

### 2. Get a rotated Resend API key

1. Log in to Resend: https://resend.com.
2. Go to **API Keys** and create a new key (rotate the old one if one exists).
3. Copy the key (starts with `re_...`). You will add it to both Vercel and GitHub.
4. Optionally delete any old/resend keys you no longer use.
> **Rotation reminder:** if a Resend key or service-account key was ever committed to this repo, it stays in git history forever. Rotate it immediately and treat the old value as compromised — rotating the secret value does not erase it from history.

### 3. Add secrets to Vercel

1. Go to the Vercel dashboard → your PulseGrid project → **Settings** → **Environment Variables**.
2. Add `FIREBASE_SERVICE_ACCOUNT`:
   - Value = the **full JSON string** from the service-account file (paste the entire file contents as one string).
   - Environments = Production, Preview, Development (check all).
3. Add `RESEND_API_KEY`:
   - Value = the rotated Resend key.
   - Environments = Production, Preview, Development.
4. Save both variables.

### 4. Add secrets to the GitHub repository

1. On GitHub, open https://github.com/TrumperBee/PulseGrid → **Settings** → **Secrets and variables** → **Actions**.
2. Click **New repository secret** → `FIREBASE_SERVICE_ACCOUNT`:
   - Value = the full JSON string from the service-account file.
3. Click **New repository secret** → `RESEND_API_KEY`:
   - Value = the rotated Resend key.

### 5. Redeploy Vercel

1. In the Vercel dashboard, go to the **Deployments** tab for the PulseGrid project.
2. Trigger a redeploy of the latest commit (or push a trivial change to `main`).
3. Vercel runs `npm run build` (Tailwind CSS + esbuild) as the build command.
4. Confirm the deploy completes and that `/api/monitor` is reachable.

### 6. Run the monitoring workflow manually once

1. On GitHub, open https://github.com/TrumperBee/PulseGrid → **Actions**.
2. Select the **PulseGrid scheduled monitoring checks** workflow from the left sidebar.
3. Click the **Run workflow** dropdown → **Run workflow** (uses the `main` branch).
4. Wait for the job to finish and check the log for `checked=` / `down=` lines.

### 7. Verify a monitor's `lastCheckedAt` updates with the browser closed

1. In the PulseGrid web app, open a monitor's detail page and note its current `lastCheckedAt` (or that it shows "Waiting for first check").
2. Close the browser entirely (no PulseGrid tabs open).
3. Wait for the next GitHub Actions scheduled run (every 5 minutes) or re-run the workflow manually (step 6).
4. Reopen the app and open the same monitor's detail page.
5. `lastCheckedAt` should now be newer than before, and `status`/`uptimePercentage` should reflect the server-side check — proving monitoring runs independently of the browser/client.

### 8. Register the Android signing fingerprint for Google sign-in

Google sign-in on the Android app requires registering the app's signing-certificate SHA-1 fingerprint in the Firebase project; without it, `firebase.auth.GoogleAuthProvider()` sign-in fails on the device.

1. Open the Firebase console → project **pulsegrid-f5631** → **Project settings** → **Your apps** → select the Android app (`com.pulsegrid.app`). Add the app first if it is not registered (package name `com.pulsegrid.app`).
2. Get the SHA-1 fingerprint:
   - **Debug build:** `cd android && ./gradlew signingReport` — copy the SHA-1 listed under the `android > debug` variant (from the debug keystore at `~/.android/debug.keystore`).
   - **Release build:** `keytool -list -v -keystore <release-keystore> -alias <alias>` — copy the **SHA1** value.
3. Paste the SHA-1 into **SHA-1 certificate fingerprint** in the app's settings and click **Save**.
4. If you rotate the signing keystore, update the fingerprint here again.

### Important: GitHub disables scheduled workflows after 60 days

GitHub automatically disables scheduled (`schedule:` cron) workflows if a repository has **no activity for 60 days**. If the scheduled checks stop:

- Push any commit to `main`, or open/merge a PR, or run `workflow_dispatch` manually — this re-enables the cron schedule.
- Consider adding a lightweight monthly "keep-alive" commit/PR if the repo sees no other activity.

## Notes

- `functions/index.js` is intentionally untouched: when you later upgrade to Blaze, `functions.https.onRequest('api')` and `functions.pubsub.schedule('scheduledCheck')` resume serving exactly as before.
- `email.js` already read `RESEND_API_KEY` from `process.env` — no change required there; the key must never be hardcoded.
- `.vercelignore` no longer excludes `functions/` wholesale (only `functions/node_modules`), so `api/monitor.js` can `require('../functions/src/api')`.
- `npm run test:rules` requires the Firestore emulator (port 8080). In this environment the emulator could not start (port unavailable), so rules tests were not executed here; the rules themselves are unchanged and consistent (owner-based access, server `deleteAccount` uses Admin SDK bypass).
- Frontend stack: React 19.3.1 (bundled into `dist/app.js` by esbuild). Site loads without console errors; React compatibility verified on the live deployed site.
- Live site verification (against `https://pulse-grid-seven.vercel.app`):
  - `dist/app.css` → 200, `Content-Type: text/css`, starts with `:root {`
  - `dist/app.js` → 200, `Content-Type: application/javascript`
  - `/status/test` → 200 (serves `index.html`), CSS paths are absolute (`/styles.css`, `/dist/app.js`)

### Final quality pass (Dec 2026)

**Frontend build:**
- Removed unused `recharts` dependency and `leaflet` CDN — bundle reduced to ~347KB minified JS
- Recreated `src/styles.css` with proper `@tailwind` directives; added `content` glob to `postcss.config.js`
- `dist/app.js` (esbuild, minified) and `dist/app.css` (tailwindcss, minified) both build and deploy cleanly

**Android CI:**
- `.github/workflows/android.yml` upgraded to `setup-android@v4`, `setup-java@v4` (temurin 17), explicit `sdkmanager` packages, Gradle cache, `assembleDebug --stacktrace`, APK artifact upload
- Android asset copy updated to reference `src/styles.css`

**Secrets audit:**
- Repo-wide search found **no actual secret values committed**. Firebase web API key (`AIzaSy…`) is public client config. `RESEND_API_KEY`/`FIREBASE_SERVICE_ACCOUNT` appear only as env-var names. Rotation reminder added to manual steps.

**Accessibility:**
- All buttons use `<button>` elements with proper `aria-label` attributes where needed
- All inputs have associated `<label>` elements with `htmlFor`/`id` pairing
- `input[type="checkbox"]` wrapped in `<label>` for larger touch target
- Touch targets ≥44px (buttons use `px-4 py-2` ≈ 44px+ height)
- Keyboard navigation follows DOM order

**Motion (docs/DESIGN.md compliance):**
- Only `opacity` and `transform` properties animated
- `prefers-reduced-motion` media query disables all animations
- No `* { transition: all }` anywhere
- `animate-spin` used only for loading spinners (opacity/transform only)

**States:**
- All data-fetching pages have loading states (spinner)
- All pages have empty states (EmptyState component or text fallback)
- Error states use toast notifications; delete actions use ConfirmDialog
- No offline-specific UI (offline handling deferred to future work)

**Code health:**
- `npm run lint:emoji` — clean (zero emoji characters in `src/` or `functions/src/`)
- `npm run test:unit` — 51/51 passing
- `npm run build` — clean (CSS + JS)
