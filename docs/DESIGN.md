# PulseGrid Design System

Source of truth for all UI work. Every UI task must follow this document.

## Direction

- **Dark theme by default**, built on CSS variables so a light theme can be added later.
- No glows, no neon, no gradients (except a subtle chart area fill), no scanlines, no particles, no decorative backgrounds.
- Calm, precise, trustworthy product dashboard in the spirit of Linear / Vercel / Better Stack.

## Color Tokens

| Token | Value | Usage |
|-------|-------|-------|
| bg | #0B0D12 | Page background |
| surface | #11141B | Card surfaces |
| surface-2 | #171B24 | Elevated surfaces |
| border | #232834 | Default borders |
| border-strong | #2F3644 | Strong borders |
| text | #E7EAF0 | Body text |
| text-muted | #9AA3B2 | Secondary text |
| text-faint | #6B7385 | Tertiary text |
| accent | #38BDF8 | Primary (sky). Hover #7DD3FC. Used ONLY for primary buttons, links, focus rings, active nav |
| operational | #34D399 | Status: operational |
| degraded | #FBBF24 | Status: degraded |
| down | #F87171 | Status: down |
| paused/pending | #6B7385 | Status: paused/pending |

Status pills use the color at ~12% opacity as background.

## Type

- **Inter** for everything (400/500/600), loaded from Google Fonts.
- **JetBrains Mono** ONLY for URLs, IDs, code and tabular numbers (use `tabular-nums`).
- Remove Syne entirely.
- Scale: 12 / 13 / 14 (body) / 16 / 20 / 24 / 30.
- Headings weight 600, slightly tight tracking.
- Sentence case everywhere, no exclamation marks, no hype copy.

## Shape & Space

- 4px grid.
- Radius: 8 (controls), 12 (cards), 16 (modals).
- Borders instead of shadows; shadow only on floating layers (menus, modals, toasts).
- Page padding: 16 mobile / 24 tablet / 32 desktop.
- Content max-width: 1200px.

## Icons

- **lucide-react only** (16/18/20px, strokeWidth 1.75).
- **ZERO emoji or pictograph characters anywhere user-visible**: UI, toasts, empty states, buttons, downloadable HTML reports, email templates.
- Add `npm run lint:emoji` (small Node script scanning `src/` and `functions/src/` for U+1F300–1FAFF, U+2600–27BF, U+2B50, U+FE0F) and run it in CI so it can never come back.

## Status System

The UI shows exactly five states: **Operational, Degraded, Down, Paused, Pending**.

- Map internal values (slow, warning, critical_warning, degraded) to Degraded plus a short reason line (e.g. "SSL certificate expires in 5 days").
- NEVER show raw enum strings with underscores.
- Status pill = dot + label.

## Data Display Rules

- No data → an em dash in neutral color, never "0.0%" in green.
- Never print epoch milliseconds or ISO strings: format with `Intl.DateTimeFormat` ("13 Dec 2026", "13 Dec, 20:33"), show relative times ("2 min ago") with the absolute time in a tooltip.
- Never write "Invalid Date": guard every date.
- Numbers right-aligned and tabular.

## Honesty Rules

- UI copy must be backed by real behavior.
- No claims about monitoring locations/regions we don't actually run.
- Empty-incident messages must reflect real data (never say "all responding correctly" if any monitor is down).

## Layout

- **Desktop >=1024px**: fixed 240px left sidebar (logo, nav with icons, user menu at the bottom) + page header (H1, one-line subtitle, primary action on the right).
- **Mobile <768px**: compact top bar + slide-in drawer, primary action as a button under the title.
- Tables become stacked rows/cards on mobile; never squeeze a table into a phone width.
- Every page: loading = skeleton, empty = EmptyState, error = inline error with Retry.

## Motion

- 150ms for hover/focus, 200-250ms for enter.
- Easing: cubic-bezier(0.2, 0.8, 0.2, 1).
- Animate only opacity and transform.
- Page enter: fade + 8px rise.
- Lists: stagger 30ms (max 8 items).
- Modal: fade + scale .98->1; on mobile it is a bottom sheet sliding up.
- Numbers count up once on first load (600ms).
- Charts draw in on mount (600ms).
- Loading = skeleton shimmer (spinners only inside buttons).
- Operational dot has a very subtle 2s ring pulse.
- Everything off under `prefers-reduced-motion`.
- Delete the global `* { transition: all }`.

## Accessibility

- WCAG AA contrast.
- Visible 2px focus ring.
- 44px minimum touch targets on mobile.
- Every input has a label.
- Modals trap focus, close on Esc and lock page scroll.
