# Direction A · Dawn Board (`?dir=a`) — Repair Round 2

## 1. Direction & Hard Rules

Dawn Board is a **Locomotive-inspired editorial dawn edition** with a **Bureau Borsche deadpan ruled Proof index**. Deep forest ink carries calm morning reading; a single warm dawn amber (`--build`) marks the active action and sealed status. Light mode shifts to pale dawn paper.

**Hard bans enforced:**
- **Zero highlighted/accent borders anywhere** — no `border-left`/`right`/`inline`/`top` accent stripes, no decorative outlines. Separation comes exclusively from spacing, surface tone, and neutral `1px solid var(--border)` hairlines.
- **Neutral inset focus ring** (`box-shadow: inset 0 0 0 2px var(--focus)`), distinct from amber.
- **Selection = fill + bold only**, unchanged box geometry, zero selection checkmarks.
- **Non-condensed body/UI/CTAs**: `Oswald` is reserved strictly for H1 mastheads and large summary numerals.
- **One `Sample` label per screen body** (no `· Sample` eyebrow suffix). Cue line never repeats the block title verbatim.
- **No shame copy** ("streak broken", "debt", "missed" as a label). Past-due open blocks are `Carried`.

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Oswald` (display mastheads & large numerals only, 500/600/700) + `Plus Jakarta Sans` (body, feature titles, row titles, buttons, UI, 400/500/600/700).

| Step | Role | Clamp / Size | Font / Weight / Leading |
|---|---|---|---|
| `--step--1` | Eyebrow / edition rule / index / status | `0.75rem` | `Plus Jakarta Sans` · 700 / 1.2 · `0.04–0.08em` tracking |
| `--step-0` | Body / row title / button / cue line | `0.9375rem–1rem` | `Plus Jakarta Sans` · 400–700 / 1.45 |
| `--step-1` | Feature block title | `clamp(1.45rem, 3.4vw, 2rem)` | `Plus Jakarta Sans` · 700 / 1.15 |
| `--step-2` | Proof metric numeral | `2rem` (`1.25rem` ratio) | `Oswald` · 700 / 1.0 · tabular |
| `--step-3` | Page masthead (`Today` / `Proof`) | `clamp(2.15rem, 5vw, 3.1rem)` | `Oswald` · 700 / 1.0 · uppercase |
| `--step-4` | Entry hero headline | `clamp(2.5rem, 6vw, 4.25rem)` | `Oswald` · 700 / 0.98 · uppercase |

All counts, times, indices, and dates use `font-variant-numeric: tabular-nums`.

## 3. Semantic Tokens & WCAG 2.2 AA Contrast Verification

| Pair | Dark (Forest Ink) | Light (Pale Dawn Paper) | High Contrast | Min AA |
|---|---|---|---|---|
| `--text` on `--page-bg` | `#f2efe7` / `#091310` · **16.43:1** | `#102019` / `#f6f2e9` · **15.13:1** | `#ffffff` / `#000000` · **21.00:1** | 4.5:1 |
| `--text-soft` on `--page-bg` | `#ced6ce` / `#091310` · **12.71:1** | `#283e35` / `#f6f2e9` · **10.27:1** | `#f0f0f0` / `#000000` · **18.43:1** | 4.5:1 |
| `--mute` on `--page-bg` | `#9fb2a8` / `#091310` · **8.46:1** | `#455a51` / `#f6f2e9` · **6.63:1** | `#e0e0e0` / `#000000` · **15.91:1** | 4.5:1 |
| `--text` on `--surface` | `#f2efe7` / `#101f1a` · **14.82:1** | `#102019` / `#ffffff` · **16.90:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 4.5:1 |
| `--mute` on `--surface` | `#9fb2a8` / `#101f1a` · **7.63:1** | `#455a51` / `#ffffff` · **7.41:1** | `#e0e0e0` / `#0a0a0a` · **15.00:1** | 4.5:1 |
| `--mute` on `--surface-2` | `#9fb2a8` / `#162a23` · **6.77:1** | `#455a51` / `#ede7da` · **6.01:1** | `#e0e0e0` / `#141414` · **13.96:1** | 4.5:1 |
| `--mute` on `--control-bg` | `#9fb2a8` / `#1b322a` · **6.12:1** | `#455a51` / `#e5dec9` · **5.51:1** | `#e0e0e0` / `#1c1c1c` · **12.91:1** | 4.5:1 |
| `--input-placeholder` on `--input-bg` | `#9fb2a8` / `#0c1814` · **8.14:1** | `#455a51` / `#faf7f0` · **6.92:1** | `#cccccc` / `#000000` · **13.08:1** | 4.5:1 |
| `--build` on `--page-bg` | `#f2a93b` / `#091310` · **9.45:1** | `#945400` / `#f6f2e9` · **5.33:1** | `#ffd166` / `#000000` · **14.56:1** | 4.5:1 |
| `--build-ink` on `--build` | `#120d03` / `#f2a93b` · **9.69:1** | `#ffffff` / `#945400` · **5.95:1** | `#000000` / `#ffd166` · **14.56:1** | 4.5:1 |
| `--maintain-ink` on `--maintain` | `#062015` / `#6ed3a5` · **9.41:1** | `#ffffff` / `#0e6f50` · **6.16:1** | `#000000` / `#6ed3a5` · **11.52:1** | 4.5:1 |
| `--danger-ink` on `--danger` | `#1a0606` / `#f26d6d` · **6.70:1** | `#ffffff` / `#b3261e` · **6.54:1** | `#000000` / `#ff6b6b` · **7.57:1** | 4.5:1 |
| `--focus` on `--page-bg` | `#e6eae7` / `#091310` · **15.54:1** | `#1e2824` / `#f6f2e9` · **13.58:1** | `#ffffff` / `#000000` · **21.00:1** | 3.0:1 |
| `--focus` on `--surface` | `#e6eae7` / `#101f1a` · **14.02:1** | `#1e2824` / `#ffffff` · **15.17:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 3.0:1 |

## 4. Components & Today Skeleton (Distinct vs B and C)

**Skeleton sequence:**
1. **Oversized Edition Masthead (`.dir-a-masthead`)**: top hairline rule (`Dawn Board` | `N sealed` + Quick tour + Edit icon), oversized `Oswald` edition numeral lockup (`12/30`), H1 `Today`, weekday + single Build/Rest + `{left} to seal` badge, single sample note if sample (no nav/rail `Sample track` duplicate, no redundant meta bar).
2. **Cardless Editorial Feature Split Band (`.dir-a-edition-feature`)**: transparent hairline-ruled horizontal split (2-column on desktop) — left: block index, status dot, mode tag, plain trigger cue (`At 7:30a` / `IF after …`), non-condensed bold title; right: SeaCodeLabs `[data-morph-check]` sharp `Check` / `Check + seal day` button (helper line shown only for last core or late retroactive checks).
3. **Locomotive Work-Index List (`.dir-a-work-index`)**: `All blocks`, thin progress hairline, full-width ruled index rows (`01`, `02`, … | time or `Anytime` | completion circle + title | `Optional`/`Carried`/`Next`, no repeated cue line).
4. **Bottom Week Edition Strip & Date Jump**: placed *below* the work-index list.
5. **Quiet Footer Nudge (`.dir-footer-nudge`)**: backup reminder only (install tip suppressed on sample).

**Entry:** Edition masthead rule (`EDITION 01`), architectural meridian horizon SVG art (`.dir-a-hero-art`, zero blob slop), concise value copy, `See a sample day` / `Set up my track` / `Start with starter blocks`, numbered 3-row ruled preview index, and 3 swatch/wireframe direction compare cards.

**Proof:** Bureau Borsche deadpan ruled index — inline ruled summary strip (no metric cards) + 14-day numbered ledger with `max-content` non-wrapping status column.

## 5. Motion Tiers & Reduced Motion

- **Tier 1 (Control swap):** `140ms ease` background/color transition.
- **Tier 2 (SeaCodeLabs Check → seal morph):** `180ms ease` flat fill/label morph directly on `[data-morph-check]` (`Checked` / `Day sealed`), zero shadow, zero confetti, `aria-live="polite"` announcement.
- **Tier 3 (Progress hairline):** `220ms ease-out` width transition on `.dir-a-progress-fill`.
- **`prefers-reduced-motion: reduce`:** all transitions/animations clamped to `0.01ms` (`animation-iteration-count: 1`).

## 6. Borrowing Matrix Slice (with Visible Proof)

| Reference | DNA Axis | Borrowed DNA | Excluded | Visible Proof in UI |
|---|---|---|---|---|
| Mobbin (shared) | Layout / states | Empty, partial, sealed, preview, pre-start, past states; first Check before account ask | Competitor templates, floating pill bars | Designed states on Today; ≤2 taps from Entry to Check |
| SeaCodeLabs (shared) | Motion | Flat success morph on button itself, no shadow, `aria-live` | Code/colours/confetti | `[data-morph-check]` morphs in place on Check and seal |
| Bureau Borsche (shared) | Proof index | Deadpan numbered ruled ledger, zero metric cards | Layouts/clients/imagery | `.dir-a-ledger` (`01`..`14`, date · type · core · status) |
| Locomotive (A) | Editorial edition | Masthead + edition line, feature split + work-index block list, bottom date strip | Site layout/copy/scroll lib | `EDITION 01` entry masthead, `.dir-a-edition-feature` + `.dir-a-work-index` |

## 7. Anti-Slop Six-Axis Self-Score

| Axis | Score (1–5) | Notes |
|---|---|---|
| Structural Originality | **4/5** | Feature split + work-index list + bottom week strip breaks the header→strip→card→list mold |
| Border & Highlight Restraint | **5/5** | Zero accent stripes or side borders; neutral 1px hairlines and inset focus ring only |
| Typography Discipline | **4/5** | `Oswald` strictly for mastheads/numerals; non-condensed `Plus Jakarta Sans` everywhere else (real fonts verified in browser preview) |
| Microcopy & Decision Aids | **5/5** | `Check + seal day` cue, trigger-only cue lines, single Sample label, plain outcome buttons |
| Reference Visibility | **4/5** | Locomotive edition/index, Bureau Borsche ruled ledger, SeaCodeLabs flat morph clearly visible |
| Accessibility & AA Contrast | **5/5** | All 3 themes ≥5.33:1 accent and ≥5.51:1 muted text on every surface; ≥44px targets; reduced-motion safe |
