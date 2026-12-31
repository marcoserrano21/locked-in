# Direction C · Daylight Camp (`?dir=c`) — Repair Round 2

## 1. Direction & Hard Rules

Daylight Camp is the lead daylight-first direction (`#f2ece1` warm bone): authored as a **Kinfolk magazine issue & contents/archive system** paired with **DIA Studio kinetic numerals and seal stamp discipline**, plus a **Bureau Borsche deadpan index** for Proof. Forest ink carries structure and selection fills; signal red-orange (`#b53416`) appears sparingly only for the active cue dot and the `SEALED` stamp. Includes a full Forest Night dark variant (`#0c1712`).

**Hard bans enforced:**
- **Zero highlighted/accent borders anywhere** — no `border-left`/`right`/`inline`/`top` accent stripes, no decorative outlines.
- **Neutral inset focus ring** (`box-shadow: inset 0 0 0 2px var(--focus)`).
- **Selection = fill + bold only**, zero selection checkmarks.
- **Zero poster tile grid** on Proof (replaced with ruled Kinfolk contents/archive index).
- **One `Sample` label per screen body**. No shame copy. No shape-illustration blobs or fake text.

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Bricolage Grotesque` (kinetic display numerals, masthead, stamp, 600/700/800) + `Source Sans 3` (body, contents index, UI, 400/500/600/700).

| Step | Role | Clamp / Size | Font / Weight / Leading |
|---|---|---|---|
| `--step--1` | Colophon / eyebrow / stamp | `0.75rem–0.875rem` | `Source Sans 3` / `Bricolage` · 700–800 / 1.2 · `0.06–0.12em` tracking |
| `--step-0` | Body / contents row / button | `0.9375rem–1.0625rem` | `Source Sans 3` · 400–700 / 1.5 |
| `--step-1` | Archive numeral / stat | `1.75rem` (`1.25rem` ratio) | `Bricolage Grotesque` · 800 / 1.0 · tabular |
| `--step-2` | Dominant stage title | `clamp(1.85rem, 4.5vw, 2.65rem)` | `Bricolage Grotesque` · 800 / 1.06 |
| `--step-3` | Page title (`Today` / `Proof`) | `clamp(2rem, 4.8vw, 3rem)` | `Bricolage Grotesque` · 800 / 1.0 |
| `--step-4` | Kinetic issue numeral / Sealed total | `clamp(2.75rem, 7vw, 4.5rem)` / `clamp(3.5rem, 10vw, 5rem)` | `Bricolage Grotesque` · 800 / 0.9 · `-0.04em` tracking |

## 3. Semantic Tokens & WCAG 2.2 AA Contrast Verification

| Pair | Daylight (Warm Bone — Default) | Forest Night (Dark Variant) | High Contrast | Min AA |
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

## 4. DIA Studio Kinetic Type Rules & Kinfolk Editorial Media

1. **Kinetic Day Numeral (`.dir-c-issue-num`, `.dir-c-big-num`)**: tabular `Bricolage Grotesque` 800, tight `-0.04em` tracking, enters with `dir-c-num-settle` (`220ms cubic-bezier(0.22, 1, 0.36, 1)` — subtle `6px` vertical settle + opacity from `0.65` to `1`).
2. **Kinetic `SEALED` Stamp (`.dir-c-stamp`)**: sharp `2px` print radius, `0.12em` tracking, sparing `--signal` fill, settles on mount via `dir-c-stamp-in` (`180ms cubic-bezier(0.2, 0.9, 0.3, 1)` — `scale(1.06) → scale(1)` with no bounce, shadow, or confetti).
3. **Daylight Light-Study Plate (`renderDaylightStudySvg`)**: restrained warm architectural window-light and shadow planes in limestone/parchment/bone tones on Entry (`168px` hero) and Today masthead (`72px` compact strip). Zero cartoons, blobs, or fake text.
4. **Reduced Motion**: `dir-c-num-settle`, `dir-c-stamp-in`, and `[data-morph-check]` transitions clamp to `0.01ms` / `none` under `prefers-reduced-motion: reduce`.

## 5. Components & Today Skeleton (Distinct vs A and B)

**Skeleton sequence:**
1. **Dominant DIA Kinetic Numeral Masthead (`.dir-c-issue-head`)**: ruled colophon (`Training camp · {Weekday}` | `{Build/Rest day · {left} to seal} · {N} sealed`), dominant oversized DIA kinetic day numeral beside `Day X of Y` + H1 `Today` + single sample note if sample (no nav `Sample track` duplicate, **no empty SVG plate strip on Today**).
2. **2-Column Magazine Spread (`.dir-c-spread`, `1240px` desktop max)**:
   - Left column: cardless open **Poster Stage** (`.dir-c-stage`) directly on warm bone with hairline bottom rule, sparing red-orange cue dot, focus index number, `Bricolage` title, trigger cue, sharp SeaCodeLabs `[data-morph-check]` `Check` / `Check + seal day` button (helper line only for last core or late retroactive checks); **horizontal 7-day strip + Date picker below the stage**.
   - Right column: **Kinfolk Numbered Contents Index (`.dir-c-contents`)** (`<ol class="dir-c-contents-list">` with prominent `01`, `02`, `03` contents numerals, stacked title + time/`Optional`/`Carried` meta, and right-aligned check circle).
3. **Quiet Footer Nudge (`.dir-footer-nudge`)**.

**Proof:** Ruled hero count (`Sealed days` oversized kinetic numeral + `Streak`, `Workouts this week`, `Build / Rest sealed`) above **Contents / Archive Index (`.dir-c-archive-list`)** — numbered `01`..`14` ruled rows with date, category (`Build`/`Rest`), dek (`done/core core`), and flat status stamp (`SEALED` / `REST SEALED` / `CARRIED` / `NOT STARTED` / `OPEN`).

## 6. Borrowing Matrix Slice (with Visible Proof)

| Reference | DNA Axis | Borrowed DNA | Excluded | Visible Proof in UI |
|---|---|---|---|---|
| Mobbin (shared) | Layout / states | Full state coverage; first Check before account ask | Competitor templates | All 6 Today states designed cleanly |
| SeaCodeLabs (shared) | Motion | Flat success morph on button, no shadow, `aria-live` | Code/colours/confetti | `[data-morph-check]` morphs to red-orange on seal |
| Bureau Borsche (shared) | Proof index | Deadpan ruled index, zero metric cards/tiles | Layouts/clients/imagery | `.dir-c-archive-list` (`01`..`14`), zero `.dir-c-wall-tile` |
| DIA Studio (C) | Kinetic type | Numeral + stamp scale/weight/motion system | Their letterforms/work | `.dir-c-issue-num` + `.dir-c-stamp` rules documented + animated |
| Kinfolk (C) | Daylight editorial | Issue colophon, contents/archive index, restrained daylight study | Their photos/masthead | Colophon header, daylight study plate, `.dir-c-contents`, `.dir-c-archive-list` |

## 7. Anti-Slop Six-Axis Self-Score

| Axis | Score (1–5) | Notes |
|---|---|---|
| Structural Originality | **5/5** | Magazine issue colophon + spread + kinetic numeral + contents/archive index replaces generic wellness cards & tile grid |
| Border & Highlight Restraint | **5/5** | Zero accent stripes or side borders; crisp 1px hairlines and neutral inset focus ring |
| Typography Discipline | **5/5** | Authored DIA numeral & stamp motion rules paired with readable `Source Sans 3` |
| Microcopy & Decision Aids | **5/5** | `Check + seal day` cue, trigger-only cue lines, single Sample label, plain outcome CTAs |
| Reference Visibility | **4/5** | Kinfolk issue/archive + daylight study + DIA kinetic numeral/stamp visibly distinct from A and B (note: CSS/SVG daylight architectural study stands in until real photography is approved) |
| Accessibility & AA Contrast | **5/5** | Daylight, Forest Night, and High Contrast all ≥5.07:1 text and ≥5.15:1 signal; ≥44px targets; reduced-motion safe |
