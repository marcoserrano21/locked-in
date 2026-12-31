# Direction B · Signal Panel (`?dir=b`)

## 1. Direction & Do-Not-Use

Signal Panel treats the daily command board as a quiet, precision instrument panel: deep ink-teal chassis, seamed flat modules with uppercase monospace spec-plate headers, numbered sequence blocks (`01`, `02`, `03`), tabular numerals throughout, and a single electric chartreuse signal key for `CHECK` and `SEALED`. Light mode shifts to cool anodized paper.

**Do NOT use:**
- Teenage Engineering orange, hardware knob/screw skeuomorphism, or copies of their typography/products.
- Sci-fi HUD cosplay: cyan neon glow, glitch text, scanlines, corner brackets, or fake telemetry.
- Decorative sparklines or fake charts on Proof.
- Highlighted borders or checkmarks on selected keys/days (selected = solid fill + bold, same size, zero layout shift).
- Guilt/shame copy ("streak broken", "debt", "penalty").

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Schibsted Grotesk` (display & body, 500/600/700/800) + `Azeret Mono` (spec-plate micro-labels, indices, cue lines, 400/500/600/700).

**Non-reuse check vs registry:** Does not reuse Italiana+Jost, Archivo+Inter+JetBrains Mono, Marcellus+Mulish, Cormorant Garamond+DM Sans, Bodoni Moda+Manrope, Baloo 2+Nunito, Space Grotesk+IBM Plex Mono, Outfit+Work Sans, Playfair Display+Karla, Fraunces+Quicksand, or current Barlow Condensed/Barlow/Instrument Serif.

| Step | Token / Role | Clamp / Size | Weight / Line-Height |
|---|---|---|---|
| `--step--1` | Spec-plate / mono tag / key index | `clamp(0.6875rem, 0.68rem + 0.1vw, 0.75rem)` | 600 / 1.2 · `Azeret Mono`, `0.06em` tracking |
| `--step-0` | Body / row label / cue line | `clamp(0.8125rem, 0.8rem + 0.15vw, 0.9375rem)` | 400–600 / 1.45 |
| `--step-1` | Action key / telemetry cell | `clamp(1.25rem, 2.5vw, 1.5rem)` | 800 / 1.05 (`Schibsted Grotesk`) |
| `--step-2` | Dominant block title | `clamp(1.5rem, 4vw, 2.15rem)` | 800 / 1.1 (`Schibsted Grotesk`) |
| `--step-3` | Page title (`Today` / `Proof`) | `clamp(2rem, 4.5vw, 2.75rem)` | 800 / 1.0 (`Schibsted Grotesk`) |
| `--step-4` | Entry hero headline | `clamp(2.1rem, 5.2vw, 3.6rem)` | 800 / 1.04 (`Schibsted Grotesk`) |

All numbers use `font-variant-numeric: tabular-nums`.

## 3. Semantic Tokens & WCAG 2.2 AA Contrast Verification

| Pair | Dark (Ink-Teal) | Light (Cool Anodized Paper) | High Contrast | Min AA |
|---|---|---|---|---|
| `--text` on `--page-bg` | `#eaf2f4` / `#081216` · **16.70:1** | `#0b1b21` / `#eef3f4` · **15.73:1** | `#ffffff` / `#000000` · **21.00:1** | 4.5:1 |
| `--text-soft` on `--page-bg` | `#c2d4da` / `#081216` · **12.38:1** | `#243c45` / `#eef3f4` · **10.38:1** | `#f0f0f0` / `#000000` · **18.43:1** | 4.5:1 |
| `--mute` on `--page-bg` | `#93afb8` / `#081216` · **8.18:1** | `#455d66` / `#eef3f4` · **6.23:1** | `#e0e0e0` / `#000000` · **15.91:1** | 4.5:1 |
| `--text` on `--surface` | `#eaf2f4` / `#0f1e24` · **15.03:1** | `#0b1b21` / `#ffffff` · **17.60:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 4.5:1 |
| `--mute` on `--surface` | `#93afb8` / `#0f1e24` · **7.36:1** | `#455d66` / `#ffffff` · **6.98:1** | `#e0e0e0` / `#0a0a0a` · **15.00:1** | 4.5:1 |
| `--mute` on `--surface-2` | `#93afb8` / `#152931` · **6.51:1** | `#455d66` / `#e2ebee` · **5.76:1** | `#e0e0e0` / `#141414` · **13.96:1** | 4.5:1 |
| `--input-placeholder` on `--input-bg` | `#93afb8` / `#0b181e` · **7.79:1** | `#455d66` / `#f6f9fa` · **6.59:1** | `#cccccc` / `#000000` · **13.08:1** | 4.5:1 |
| `--build` on `--page-bg` | `#c8f53b` / `#081216` · **14.96:1** | `#476600` / `#eef3f4` · **5.92:1** | `#d4ff33` / `#000000` · **18.15:1** | 4.5:1 |
| `--build-ink` on `--build` | `#091405` / `#c8f53b` · **14.89:1** | `#ffffff` / `#476600` · **6.63:1** | `#000000` / `#d4ff33` · **18.15:1** | 4.5:1 |
| `--maintain-ink` on `--maintain` | `#061a20` / `#7bd4e8` · **10.56:1** | `#ffffff` / `#0e6378` · **6.83:1** | `#000000` / `#7bd4e8` · **12.42:1** | 4.5:1 |
| `--danger-ink` on `--danger` | `#1a0505` / `#ff6b6b` · **7.09:1** | `#ffffff` / `#b82323` · **6.36:1** | `#000000` / `#ff6b6b` · **7.57:1** | 4.5:1 |
| `--focus` on `--page-bg` | `#e2eaec` / `#081216` · **15.53:1** | `#182428` / `#eef3f4` · **14.19:1** | `#ffffff` / `#000000` · **21.00:1** | 3.0:1 |
| `--focus` on `--surface` | `#e2eaec` / `#0f1e24` · **13.98:1** | `#182428` / `#ffffff` · **15.89:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 3.0:1 |

## 4. Motion Tiers & Reduced Motion

- **Tier 1 (Key press feedback):** crisp `140ms ease` background/color transition on key-column nav buttons and numbered block rows.
- **Tier 2 (Readout update):** immediate state swap in telemetry cells and meter bars; zero decorative loops.
- **Tier 3 (Entry skeleton):** subtle opacity pulse removed on first animation frame (`aria-busy="false"`).
- **Seal ceremony:** flat `STATUS // DAY SEALED` readout module, zero confetti.
- **`prefers-reduced-motion: reduce`:** all animations/transitions clamped to `0.01ms`.

## 5. Accessibility (WCAG 2.2 AA)

- Every key button, tab key, day selector, sequence row, Privacy link, and prototype switcher link is `>= 44px` (`50–54px` for hardware-style nav and primary `CHECK NN` keys).
- Neutral `--focus` outline (`2px solid`, `3px` offset) distinct from the chartreuse signal color.
- Selected keys use solid chartreuse fill + dark ink + bold weight, same dimensions, zero checkmarks on selection.
- `aria-live="polite"` announces Check/seal status updates cleanly.
- Skeleton loader uses `aria-busy="true"`, `pointer-events: none`, and settles to hidden on first frame so it never traps.
- Helper/trust copy is separated from the entry key bank.

## 6. CSS Token Block

```css
html[data-direction="b"] {
  color-scheme: dark;
  --page-bg: #081216;
  --bg: #081216;
  --header-bg: #081216;
  --surface: #0f1e24;
  --surface-2: #152931;
  --input-bg: #0b181e;
  --input-border: #33505c;
  --text: #eaf2f4;
  --text-soft: #c2d4da;
  --mute: #93afb8;
  --build: #c8f53b;
  --build-ink: #091405;
  --maintain: #7bd4e8;
  --maintain-ink: #061a20;
  --danger: #ff6b6b;
  --danger-ink: #1a0505;
  --focus: #e2eaec;
  --border: #233c46;
  --rail: #233c46;
  --dir-font-display: "Schibsted Grotesk", system-ui, sans-serif;
  --dir-font-body: "Schibsted Grotesk", system-ui, sans-serif;
  --dir-font-mono: "Azeret Mono", monospace;
}

html[data-direction="b"][data-theme="light"] {
  color-scheme: light;
  --page-bg: #eef3f4;
  --bg: #eef3f4;
  --header-bg: #eef3f4;
  --surface: #ffffff;
  --surface-2: #e2ebee;
  --input-bg: #f6f9fa;
  --input-border: #6d838c;
  --text: #0b1b21;
  --text-soft: #243c45;
  --mute: #455d66;
  --build: #476600;
  --build-ink: #ffffff;
  --maintain: #0e6378;
  --maintain-ink: #ffffff;
  --danger: #b82323;
  --danger-ink: #ffffff;
  --focus: #182428;
  --border: #c4d3d8;
  --rail: #c4d3d8;
}
```

## 7. Wireframe Notes (Mobile 390px & Desktop 1440px)

- **Entry:** Single framed chassis module with `MOD 00 // LOCKED-IN` spec plate, hero headline, 3 side-by-side (desktop) / stacked (mobile) mechanism modules (`01 // CUE LINE`, `02 // CARRY`, `03 // REST SEAL`), primary key stack, separated trust line + `PRIVACY & DATA` mono link.
- **Today:** Chassis readout header (`UNIT // TODAY`, 4 tabular cells: `RUN`, `SEALED`, `CORE`, `MODE`), `01 // BLOCK NN` dominant module with monospace cue line and full-width chartreuse `CHECK NN` key, calm `CARRY` bar when earlier blocks remain open, then `02 // SEQUENCE` module with 7-key day row and numbered rows (`01`, `02`, `03`, ...). Desktop uses a clean 2-column layout: `200px` sticky left key-column nav + `880px` max main instrument stack (no crowding right aside).
- **Check:** Full remount via `toggle-block` advances `01 // BLOCK NN`, updates `CORE` and `% CORE` telemetry cells, and updates `aria-live="polite"`.
- **Seal:** Flat `STATUS // DAY SEALED` card with 4-cell readout (`CORE`, `DAY`, `TOTAL`, `RUN`), tomorrow's cue, `SHARE PROOF`, and `KEEP MOVING`.
- **Proof:** Pure readout deck: `01 // TOTALS` 4-cell grid, `02 // SPLIT` Build vs Rest horizontal meters, `03 // LOG 14D` tabular status matrix (`Date | Type | Core | Status`), optional Day 30 review, and `04 // EXPORT` share proof module. Zero fake charts.
- **Nav:** Mobile fixed bottom key row (`<= 5` tabs from `visibleTabs(state)`). Desktop sticky left vertical key column with numbered `01..05` keys and `UNIT // LOCAL` (or `UNIT // SAMPLE`) chassis header.

## 8. Borrowing Matrix Slice

| Reference | Borrowed DNA | Excluded |
|---|---|---|
| Mobbin (Layout) | Bottom key row `<= 5` on mobile, thumb-reach `CHECK` key, explicit empty/standby/preview/sealed states | Competitor dashboards, floating pill bars |
| Territory Studio (Motion) | Data-first readout hierarchy, tabular numerals, status color reserved for state | Sci-fi glow, corner brackets, glitch decode effects |
| Teenage Engineering (Wildcard) | Seamed labelled panel modules, uppercase spec-plate micro-labels, numbered blocks (`01/02/03`), one loud signal key | Orange accent, product/type copies, decorative hardware screws |

## 9. Anti-Sameness Check

- **Vs Tropes:** Instrument chassis with numbered modules and tabular matrix replaces generic card bentos, Linear rows, and fitness neon.
- **Vs Siblings:** Only direction with monospace spec-plates, numbered sequence keys, 2-column desktop left key-column nav, and tabular log-table Proof.
- **Vs Registry:** New font pairing (`Schibsted Grotesk` + `Azeret Mono`), zero hero media/estimator tropes, single dominant `CHECK NN` key.
