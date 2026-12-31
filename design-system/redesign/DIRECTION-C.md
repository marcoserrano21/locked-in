# Locked-In Design System — Daylight Camp

Daylight Camp is the sole rendered design system for Locked-In. It combines a **Kinfolk magazine issue & contents/archive calm**, **DIA Studio kinetic numerals and seal stamp discipline**, **Bureau Borsche deadpan ruled index**, **Mobbin state coverage**, and **SeaCodeLabs flat button morph** feedback.

Default surface is **Daylight** (`#f2ece1` warm bone, forest ink `#13261e`). Users can switch explicitly in **Profile → Theme** to **Forest Night** (`#0c1712`) or **High Contrast** (`#000000`).

---

## 1. Hard Design Rules

- **Zero accent or highlighted borders anywhere**: no side stripes, no thick single-sided borders, no accent-colored borders or outlines, no inset stripe shadows. Structural rules are neutral `1px` `--border` hairlines only.
- **Neutral inset focus ring**: `box-shadow: inset 0 0 0 2px var(--focus)`.
- **Selection = fill + bold only**: solid `--control-selected-bg` fill, `--control-selected-text` ink, `font-weight: 700`, zero selection checkmarks.
- **Constant border widths**: buttons keep `1px solid` border width across all states for zero layout shift.
- **Poster radii**: `2px` square-ish poster geometry across controls, panels, modals, toasts, and stamps (no pill clutter).
- **Flat surfaces**: no drop shadows, no glow, no sparkles, no confetti.
- **Minimum targets & honest labels**: `>=44px` interactive targets, WCAG 2.2 AA contrast, single `Sample` label per sample screen total, shame-free microcopy.
- **No legacy switcher chrome**: `a.js`, `b.js`, and `renderPrototypeSwitcher` remain unused on disk; `?dir=` resolves harmlessly to Daylight Camp.

---

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Bricolage Grotesque` (display, mastheads, kinetic numerals, stamps, 600/700/800) + `Source Sans 3` (body, contents index, controls, 400/500/600/700). No other font families are loaded in `index.html`.

| Step | Role | Size / Clamp | Font · Weight · Leading · Tracking |
|---|---|---|---|
| `--step--1` | Colophon / eyebrow / stamp | `0.75rem–0.875rem` | `Source Sans 3` / `Bricolage Grotesque` · 700–800 · 1.2 · `0.06–0.12em` |
| `--step-0` | Body / contents row / button | `0.9375rem–1.0625rem` | `Source Sans 3` · 400–700 · 1.5 |
| `--step-1` | Archive numeral / rail issue | `1.35rem–1.75rem` | `Bricolage Grotesque` · 800 · 1.0 · tabular |
| `--step-2` | Stage / card heading | `clamp(1.85rem, 4.5vw, 2.65rem)` | `Bricolage Grotesque` · 800 · 1.06 |
| `--step-3` | Page title (`Today`, `Proof`, `Train`, `Profile`) | `clamp(2rem, 4.8vw, 3rem)` | `Bricolage Grotesque` · 800 · 1.0 |
| `--step-4` | Kinetic day / entry numeral | `clamp(3.75rem, 12vw, 6.25rem)` / `clamp(5.5rem, 23vw, 9rem)` | `Bricolage Grotesque` · 800 · `0.82–0.84` · `-0.045em` to `-0.055em` |

---

## 3. Semantic Tokens & Verified WCAG 2.2 AA Contrast

| Pair | Daylight (Default) | Forest Night (Dark) | High Contrast | Min AA |
|---|---|---|---|---|
| `--text` on `--page-bg` | `#13261e` / `#f2ece1` · **13.49:1** | `#f1ece1` / `#0c1712` · **15.54:1** | `#ffffff` / `#000000` · **21.00:1** | 4.5:1 |
| `--text-soft` on `--page-bg` | `#2b4237` / `#f2ece1` · **9.22:1** | `#ced7ce` / `#0c1712` · **12.41:1** | `#f0f0f0` / `#000000` · **18.43:1** | 4.5:1 |
| `--mute` on `--page-bg` | `#475a50` / `#f2ece1` · **6.28:1** | `#9fb4a8` / `#0c1712` · **8.34:1** | `#e0e0e0` / `#000000` · **15.91:1** | 4.5:1 |
| `--text` on `--surface` | `#13261e` / `#fbf8f2` · **14.97:1** | `#f1ece1` / `#13231c` · **13.87:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 4.5:1 |
| `--mute` on `--surface` | `#475a50` / `#fbf8f2` · **6.96:1** | `#9fb4a8` / `#13231c` · **7.45:1** | `#e0e0e0` / `#0a0a0a` · **15.00:1** | 4.5:1 |
| `--mute` on `--surface-2` | `#475a50` / `#e7dfcf` · **5.57:1** | `#9fb4a8` / `#1b3026` · **6.39:1** | `#e0e0e0` / `#141414` · **13.96:1** | 4.5:1 |
| `--mute` on `--control-bg` | `#475a50` / `#dfd5c3` · **5.07:1** | `#9fb4a8` / `#20372c` · **5.82:1** | `#e0e0e0` / `#1c1c1c` · **12.91:1** | 4.5:1 |
| `--input-placeholder` on `--input-bg` | `#475a50` / `#fbf8f2` · **6.96:1** | `#9fb4a8` / `#0e1b15` · **8.07:1** | `#cccccc` / `#000000` · **13.08:1** | 4.5:1 |
| `--build` on `--page-bg` | `#164232` / `#f2ece1` · **9.61:1** | `#69d6a3` / `#0c1712` · **10.24:1** | `#39ff14` / `#000000` · **15.49:1** | 4.5:1 |
| `--build-ink` on `--build` | `#fbf8f2` / `#164232` · **10.65:1** | `#071f14` / `#69d6a3` · **9.67:1** | `#000000` / `#39ff14` · **15.49:1** | 4.5:1 |
| `--signal` on `--page-bg` | `#b53416` / `#f2ece1` · **5.15:1** | `#f36843` / `#0c1712` · **5.99:1** | `#ff7a59` / `#000000` · **8.18:1** | 4.5:1 |
| `--signal-ink` on `--signal` | `#ffffff` / `#b53416` · **6.06:1** | `#1a0803` / `#f36843` · **6.36:1** | `#000000` / `#ff7a59` · **8.18:1** | 4.5:1 |
| `--maintain-ink` on `--maintain` | `#ffffff` / `#8a5300` · **6.33:1** | `#1f1300` / `#f0b347` · **9.77:1** | `#000000` / `#ffd400` · **14.67:1** | 4.5:1 |
| `--danger-ink` on `--danger` | `#ffffff` / `#b52318` · **6.53:1** | `#1c0505` / `#f56a6a` · **6.66:1** | `#000000` / `#ff6b6b` · **7.57:1** | 4.5:1 |
| `--focus` on `--page-bg` | `#1e2420` / `#f2ece1` · **13.45:1** | `#eaece8` / `#0c1712` · **15.40:1** | `#ffffff` / `#000000` · **21.00:1** | 3.0:1 |
| `--focus` on `--surface` | `#1e2420` / `#fbf8f2` · **14.91:1** | `#eaece8` / `#13231c` · **13.75:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 3.0:1 |

---

## 4. Motion Tiers

| Interaction | Mechanism | Timing / Easing | Reduced Motion |
|---|---|---|---|
| Check / Seal button morph | `[data-morph-check]` flat fill morph (`--maintain` or `--signal`), no shadow, `aria-live` announcement | `180ms ease` | Instant final state (`0.01ms`) |
| Seal stamp ceremony | `dir-c-stamp-ceremony` on `.dir-c-stamp` and `.wc-badge`: `scale(1.08) rotate(-2.5deg)` → `scale(1) rotate(0deg)` | `220ms cubic-bezier(0.2, 0.9, 0.3, 1)` | Instant static poster (`animation: none`) |
| Kinetic numerals | `dir-c-num-settle` on `.dir-c-issue-num` and `.dir-c-hero-num`, tabular figures | `220–240ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant static poster (`animation: none`) |
| Layout-mirroring skeleton | Load skeleton in `index.html` mirrors Today masthead, numeral block, stage, and ruled rows (`aria-busy="true"`, stalled-load fallback) | Replaced on first render | Static, no pulse |

---

## 5. Surfaces & Component Coverage

Layered in `src/directions/daylight.css` after `src/directions/directions.css`:

- **Entry**: generated daylight camp hero photo (embedded base64 in `src/directions/daylight-camp-hero-data.js` for UTF-8 snapshot pushes, eye-checked full size) inside the print plate with kinetic `01` numeral + `SEALED` stamp overlays and ruled caption, outcome CTAs, ruled Contents preview, single `Sample` mention (`See a sample day`). Load skeleton is the Today-mirroring splash in `index.html` (`aria-busy`, reduced-motion static, stalled-load fallback).
- **Onboarding (3 steps)**: ruled header progress rail, `2px` square-ish choice tiles (fill + bold selection, zero checkmarks), constant `1px` buttons.
- **Today**: Kinfolk issue colophon, oversized kinetic day numeral, open poster stage with trigger-only cue line and count+helper Check button (`Check · N/M`, `Check + seal day · N/M`), 7-day strip + date jump, numbered Contents index, desktop contents rail (`renderDaylightRail`: issue/date, streak, core today, build/rest days, tomorrow, on-device backup colophon; zero duplicate `Sample` label).
- **Train (builder + active session + completion)**: flat ruled set rows (zero inset stripes), `2px` muscle pick cells and timers, flat completion stamp (glow/sparkles/confetti disabled).
- **Hustle (outreach + creator)**: ruled rows, mode/section segments, outcome labels (`Mark done` / `Done`, `Edit playbook`).
- **Proof**: deadpan Bureau Borsche ruled archive index (`01`..`14`) + ruled totals `<dl>` (no tile grid or bento cards), End review accordion, flat share range card.
- **Miles / Money**: ruled session rows, target limit + hard cap progress bar (no `soft stop` / `not vibes` jargon).
- **Profile**: flat ruled settings panels, theme toggle reaching Forest Night (`dark`) and High Contrast (`high`), irreversible Reset/Restart copy explicitly naming backup guidance.
- **Modals, toasts, banners, empty/error states**: flat `2px` sheets and banners with `1px` neutral rules, `44px` targets, neutral inset focus rings.
- **Branded 404**: unknown hash routes display a `404` stamp, plain `"Oops, that page does not exist"`, and `"Stay on Today"` recovery button in the same Daylight Camp system.

---

## 6. Hero Media

Entry hero is generated daylight camp photography (embedded base64 in `src/directions/daylight-camp-hero-data.js`, 1600x1067, eye-checked full size 2026-12-30: bench, notebook, towel, gravel path, distant runner stretching, no text/logos/garbled parts) inside the print plate, with the kinetic `01` numeral and `SEALED` stamp as flat overlays and a ruled issue caption. No shape illustration, no text-only hero.

---

## 7. Borrowing Matrix

| Reference | DNA Axis | Borrowed DNA | Excluded | Visible Proof in UI |
|---|---|---|---|---|
| Mobbin | Layout / states | Full state coverage; first Check reachable before account ask | Competitor templates | Empty, partial, sealed, pre-start, future, past, error, and branded 404 states styled cleanly |
| SeaCodeLabs | Motion | Flat success morph on Check button, no shadow, `aria-live` | Code, confetti, drop shadows | `[data-morph-check]` morphs in place and announces state via `[data-direction-live]` |
| Bureau Borsche | Proof index | Deadpan ruled index, zero metric cards or tile grids | Clients, layouts, imagery | `.dir-c-archive-list` (`01`..`14`) and `.dir-c-summary-index` ruled `<dl>` |
| DIA Studio | Kinetic type | Type as identity with numeral + stamp motion rules | Their letterforms/work | `.dir-c-issue-num`, `.dir-c-hero-num`, and `.dir-c-stamp` (`dir-c-stamp-ceremony`) |
| Kinfolk | Daylight editorial | Issue colophon, contents/archive index, calm daylight canvas | Their photos/masthead | `.dir-c-colophon`, `.dir-c-contents-list`, `.dir-c-archive-list`, `.dir-rail-c` |
