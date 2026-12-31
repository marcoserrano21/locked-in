# Direction A · Dawn Board (`?dir=a`)

## 1. Direction & Do-Not-Use

Dawn Board is an editorial training-camp command board: deep forest ink at dawn, a single warm dawn amber signal reserved for the next action and sealed proof, condensed uppercase headlines, and a continuous vertical timeline spine that answers "what do I do next?" in under five seconds. Light mode shifts to pale dawn paper.

**Do NOT use:**
- Purple/blue SaaS dark glows, Linear issue rows, or Notion doc-tree metaphors.
- Confetti bursts, flame streak counters, activity rings, or fitness-neon green/pink.
- Pill clutter for filters/statuses/CTAs (use small crisp radii, status dots, and plain words).
- Highlighted borders or checkmarks on selected tabs/days (selected = solid fill + bold, same size, zero layout shift).
- Guilt/shame copy ("streak broken", "debt", "failed"). Missed blocks carry forward cleanly.

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Oswald` (display, 500/600/700) + `Plus Jakarta Sans` (body & UI, 400/500/600/700).

**Non-reuse check vs registry:** Does not reuse Italiana+Jost, Archivo+Inter+JetBrains Mono, Marcellus+Mulish, Cormorant Garamond+DM Sans, Bodoni Moda+Manrope, Baloo 2+Nunito, Space Grotesk+IBM Plex Mono, Outfit+Work Sans, Playfair Display+Karla, Fraunces+Quicksand, or current Barlow Condensed/Barlow/Instrument Serif.

| Step | Token / Role | Clamp / Size | Weight / Line-Height |
|---|---|---|---|
| `--step--1` | Eyebrow / time rail / micro tag | `clamp(0.6875rem, 0.65rem + 0.15vw, 0.75rem)` | 700 / 1.2 · `0.08–0.1em` tracking |
| `--step-0` | Body / row title / button | `clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)` | 400–600 / 1.45 |
| `--step-1` | CTA / subhead / ledger date | `clamp(1.0625rem, 1rem + 0.2vw, 1.1875rem)` | 700 / 1.2 |
| `--step-2` | Dominant focus title | `clamp(1.75rem, 4.5vw, 2.5rem)` | 700 / 1.08 (`Oswald`) |
| `--step-3` | Page title (`Today` / `Proof`) | `clamp(2.15rem, 5vw, 3.1rem)` | 700 / 1.0 (`Oswald`, uppercase) |
| `--step-4` | Entry hero headline | `clamp(2.5rem, 6vw, 4.25rem)` | 700 / 0.98 (`Oswald`, uppercase) |

All counts, times, ratios, and ledger dates use `font-variant-numeric: tabular-nums`.

## 3. Semantic Tokens & WCAG 2.2 AA Contrast Verification

| Pair | Dark (Forest Ink) | Light (Pale Dawn Paper) | High Contrast | Min AA |
|---|---|---|---|---|
| `--text` on `--page-bg` | `#f2efe7` / `#091310` · **16.43:1** | `#102019` / `#f6f2e9` · **15.13:1** | `#ffffff` / `#000000` · **21.00:1** | 4.5:1 |
| `--text-soft` on `--page-bg` | `#ced6ce` / `#091310` · **12.71:1** | `#283e35` / `#f6f2e9` · **10.27:1** | `#f0f0f0` / `#000000` · **18.43:1** | 4.5:1 |
| `--mute` on `--page-bg` | `#99aca2` / `#091310` · **7.89:1** | `#495e55` / `#f6f2e9` · **6.23:1** | `#e0e0e0` / `#000000` · **15.91:1** | 4.5:1 |
| `--text` on `--surface` | `#f2efe7` / `#101f1a` · **14.82:1** | `#102019` / `#ffffff` · **16.90:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 4.5:1 |
| `--mute` on `--surface` | `#99aca2` / `#101f1a` · **7.12:1** | `#495e55` / `#ffffff` · **6.96:1** | `#e0e0e0` / `#0a0a0a` · **15.00:1** | 4.5:1 |
| `--mute` on `--surface-2` | `#99aca2` / `#162a23` · **6.32:1** | `#495e55` / `#ede7da` · **5.65:1** | `#e0e0e0` / `#141414` · **13.96:1** | 4.5:1 |
| `--input-placeholder` on `--input-bg` | `#99aca2` / `#0c1814` · **7.59:1** | `#495e55` / `#faf7f0` · **6.51:1** | `#cccccc` / `#000000` · **13.08:1** | 4.5:1 |
| `--build` on `--page-bg` | `#f2a93b` / `#091310` · **9.45:1** | `#945400` / `#f6f2e9` · **5.33:1** | `#ffd166` / `#000000` · **14.56:1** | 4.5:1 |
| `--build-ink` on `--build` | `#120d03` / `#f2a93b` · **9.69:1** | `#ffffff` / `#945400` · **5.95:1** | `#000000` / `#ffd166` · **14.56:1** | 4.5:1 |
| `--maintain-ink` on `--maintain` | `#062015` / `#6ed3a5` · **9.41:1** | `#ffffff` / `#0e6f50` · **6.16:1** | `#000000` / `#6ed3a5` · **11.52:1** | 4.5:1 |
| `--danger-ink` on `--danger` | `#1a0606` / `#f26d6d` · **6.70:1** | `#ffffff` / `#b3261e` · **6.54:1** | `#000000` / `#ff6b6b` · **7.57:1** | 4.5:1 |
| `--focus` on `--page-bg` | `#e6eae7` / `#091310` · **15.54:1** | `#1e2824` / `#f6f2e9` · **13.58:1** | `#ffffff` / `#000000` · **21.00:1** | 3.0:1 |
| `--focus` on `--surface` | `#e6eae7` / `#101f1a` · **14.02:1** | `#1e2824` / `#ffffff` · **15.17:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 3.0:1 |

## 4. Motion Tiers & Reduced Motion

- **Tier 1 (Control state change):** `140ms ease` background/color swap on nav buttons, day strip, and block rows.
- **Tier 2 (Progress readout):** `220ms ease-out` width transition on `.dir-a-progress-fill` when a block is checked.
- **Tier 3 (Entry skeleton):** subtle opacity pulse (`1.2s ease-in-out alternate`), removed immediately once JS mounts (`is-ready`, `aria-busy="false"`).
- **Seal ceremony:** flat dawn badge overlay, zero confetti, zero particle bursts.
- **`prefers-reduced-motion: reduce`:** all animations/transitions clamped to `0.01ms` (`animation-iteration-count: 1`); skeleton animation disabled.

## 5. Accessibility (WCAG 2.2 AA)

- Every interactive target (`btn`, `icon-btn`, nav item, day button, spine row, switcher link, Privacy link) is `>= 44px` (`48–54px` on primary CTAs/rows).
- Neutral `--focus` (`#e6eae7` dark / `#1e2824` light / `#ffffff` high) with `2px solid` outline and `3px` offset.
- Selected controls (nav tab, active day, share range) use solid fill + bold weight with unchanged box geometry and zero checkmarks.
- Checkmarks appear only inside task completion circles and SVG check glyphs.
- `aria-live="polite"` region (`[data-direction-live]` synced to persistent `#direction-live`) announces core count, next block, and sealed state on Check/seal.
- Entry skeleton uses `aria-busy="true"` while loading, `pointer-events: none`, zero focusable descendants, and flips to `aria-busy="false"` on first animation frame so it never traps.
- Helper/trust copy is separated from button groups with explicit vertical margin (`>= 1.25rem` on entry).

## 6. CSS Token Block

```css
html[data-direction="a"] {
  color-scheme: dark;
  --page-bg: #091310;
  --bg: #091310;
  --header-bg: #091310;
  --surface: #101f1a;
  --surface-2: #162a23;
  --input-bg: #0c1814;
  --input-border: #334f45;
  --text: #f2efe7;
  --text-soft: #ced6ce;
  --mute: #99aca2;
  --build: #f2a93b;
  --build-ink: #120d03;
  --maintain: #6ed3a5;
  --maintain-ink: #062015;
  --danger: #f26d6d;
  --danger-ink: #1a0606;
  --focus: #e6eae7;
  --border: #253b33;
  --rail: #253b33;
  --dir-font-display: "Oswald", sans-serif;
  --dir-font-body: "Plus Jakarta Sans", system-ui, sans-serif;
}

html[data-direction="a"][data-theme="light"] {
  color-scheme: light;
  --page-bg: #f6f2e9;
  --bg: #f6f2e9;
  --header-bg: #f6f2e9;
  --surface: #ffffff;
  --surface-2: #ede7da;
  --input-bg: #faf7f0;
  --input-border: #7d7666;
  --text: #102019;
  --text-soft: #283e35;
  --mute: #495e55;
  --build: #945400;
  --build-ink: #ffffff;
  --maintain: #0e6f50;
  --maintain-ink: #ffffff;
  --danger: #b3261e;
  --danger-ink: #ffffff;
  --focus: #1e2824;
  --border: #d4ccb9;
  --rail: #d4ccb9;
}
```

## 7. Wireframe Notes (Mobile 390px & Desktop 1440px)

- **Entry:** Mobile stacks hero headline + value copy + 3 CTAs + trust/Privacy, then vertical 3-step spine preview. Desktop splits into asymmetric 2-column grid (1.1fr lead / 0.9fr vertical spine preview).
- **Today:** Mobile renders compact header, inline meta bar (`Day X/Y · Sealed N · Core X/Y`), 7-day strip + date picker, dominant one-next block card with cue line and `54px` amber `Check` button, optional shame-free carry notice, then vertical timeline spine (time rail | node | row button). Desktop widens into 3 columns: `220px` editorial left nav rail | central spine | `280px` shared track context rail.
- **Check:** Tapping `Check` toggles via `data-action="toggle-block"` with full remount (Today patch fast-path disabled in direction mode), advances focus to the next core block, updates progress rail width, and updates `aria-live="polite"`.
- **Seal:** Completing the last core block opens flat dawn overlay (`DAY SEALED` badge, `Board locked.`, core/day/total sealed/run readout, tomorrow's first cue line, `Share proof`, `Keep moving`). No confetti.
- **Proof:** 4-metric tabular strip (`Sealed days`, `Current run`, `Workouts / wk`, `Build / Rest`) above a chronological 14-day horizontal ledger list showing date, weekday + Build/Rest, `done/core`, and status (`Sealed` / `Rest sealed` / `Carried` / `Open`). Optional Day 30 review + share range block.
- **Nav:** Mobile fixed bottom bar (icon + label, `<= 5` tabs from `visibleTabs(state)`). Desktop sticky left vertical rail with `Locked-In` wordmark and Sample/track subtitle.

## 8. Borrowing Matrix Slice

| Reference | Borrowed DNA | Excluded |
|---|---|---|
| Mobbin (Layout) | Bottom tab bar `<= 5` with icon+label; primary `Check` in thumb zone; explicit empty/preview/past/sealed states | Specific competitor layouts, calendar home, chart bento |
| Territory Studio (Motion) | Motion strictly explains state change (progress rail fill, active tab fill); tabular numerals | Sci-fi HUD glow, corner brackets, scan lines, fake telemetry |
| Teenage Engineering (Wildcard) | One dawn signal colour (`--build`) reserved for next action + seal; calm flat seams | Orange hardware clone, tiny unreadable labels, skeuomorphic knobs |

## 9. Anti-Sameness Check

- **Vs Tropes:** Vertical timeline spine replaces SaaS card grids, Notion trees, and calendar homes. Zero pills, zero flames, zero fake charts.
- **Vs Siblings:** Only direction with condensed `Oswald` display, continuous vertical timeline rail, 3-column desktop editorial shell, and ledger-list Proof. Distinct from B (instrument panel + left key-column + table readout) and C (daylight camp banner + horizontal day strip + poster wall).
- **Vs Registry:** New font pairing (`Oswald` + `Plus Jakarta Sans`), live-tool-first hero, board→next→check→seal→ledger sequence, single dominant key CTA.
