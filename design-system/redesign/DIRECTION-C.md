# Direction C · Daylight Camp (`?dir=c`)

## 1. Direction & Do-Not-Use

Daylight Camp is warm-bone daylight-first (`#f2ece1`): a physical training-camp board pinned to a bright wall. Deep forest ink carries hierarchy and solid selected fills, while signal red-orange (`#b53416`) is used sparingly only for the active cue dot and the `SEALED` stamp. Includes a full Forest Night dark variant (`#0c1712`) when the user toggles Dark in Profile.

**Do NOT use:**
- Orange as a full-screen surface wash or loud neon gradients (signal red-orange is strictly a sparing stamp/dot).
- Calendar-grid home screen (Today uses a 7-day horizontal strip only; Proof uses a 14-day poster wall).
- Confetti bursts, streaks-at-risk guilt warnings, or pill clutter.
- Highlighted borders or checkmarks on selected tabs/days (selected = solid deep forest fill + warm bone bold text, same size, zero layout shift).

## 2. Typography Clamp Scale & Font Pairing

**Pairing:** `Bricolage Grotesque` (poster display, 600/700/800) + `Source Sans 3` (body & UI, 400/500/600/700).

**Non-reuse check vs registry:** Does not reuse Italiana+Jost, Archivo+Inter+JetBrains Mono, Marcellus+Mulish, Cormorant Garamond+DM Sans, Bodoni Moda+Manrope, Baloo 2+Nunito, Space Grotesk+IBM Plex Mono, Outfit+Work Sans, Playfair Display+Karla, Fraunces+Quicksand, or current Barlow Condensed/Barlow/Instrument Serif.

| Step | Token / Role | Clamp / Size | Weight / Line-Height |
|---|---|---|---|
| `--step--1` | Eyebrow / strip state / stamp | `clamp(0.6875rem, 0.65rem + 0.15vw, 0.75rem)` | 700–800 / 1.2 · `0.06–0.09em` tracking |
| `--step-0` | Body / block row / button | `clamp(0.9375rem, 0.9rem + 0.15vw, 1.0625rem)` | 400–700 / 1.5 |
| `--step-1` | Wall tile numeral / stat | `clamp(1.75rem, 3vw, 2rem)` | 800 / 1.0 (`Bricolage Grotesque`) |
| `--step-2` | Dominant poster stage title | `clamp(1.9rem, 5vw, 2.75rem)` | 800 / 1.06 (`Bricolage Grotesque`) |
| `--step-3` | Page title (`Today` / `Proof`) | `clamp(2.25rem, 5.5vw, 3.25rem)` | 800 / 1.0 (`Bricolage Grotesque`) |
| `--step-4` | Entry hero / Proof sealed total | `clamp(2.5rem, 6vw, 4.35rem)` | 800 / 0.98 (`Bricolage Grotesque`) |

All numbers use `font-variant-numeric: tabular-nums`.

## 3. Semantic Tokens & WCAG 2.2 AA Contrast Verification

| Pair | Daylight (Warm Bone — Default) | Forest Night (Dark Variant) | High Contrast | Min AA |
|---|---|---|---|---|
| `--text` on `--page-bg` | `#13261e` / `#f2ece1` · **13.49:1** | `#f1ece1` / `#0c1712` · **15.54:1** | `#ffffff` / `#000000` · **21.00:1** | 4.5:1 |
| `--text-soft` on `--page-bg` | `#2b4237` / `#f2ece1` · **9.22:1** | `#ced7ce` / `#0c1712` · **12.41:1** | `#f0f0f0` / `#000000` · **18.43:1** | 4.5:1 |
| `--mute` on `--page-bg` | `#4b5e54` / `#f2ece1` · **5.90:1** | `#99aea2` / `#0c1712` · **7.79:1** | `#e0e0e0` / `#000000` · **15.91:1** | 4.5:1 |
| `--text` on `--surface` | `#13261e` / `#fbf8f2` · **14.97:1** | `#f1ece1` / `#13231c` · **13.87:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 4.5:1 |
| `--mute` on `--surface` | `#4b5e54` / `#fbf8f2` · **6.54:1** | `#99aea2` / `#13231c` · **6.95:1** | `#e0e0e0` / `#0a0a0a` · **15.00:1** | 4.5:1 |
| `--mute` on `--surface-2` | `#4b5e54` / `#e7dfcf` · **5.24:1** | `#99aea2` / `#1b3026` · **5.96:1** | `#e0e0e0` / `#141414` · **13.96:1** | 4.5:1 |
| `--input-placeholder` on `--input-bg` | `#4b5e54` / `#fbf8f2` · **6.54:1** | `#99aea2` / `#0e1b15` · **7.53:1** | `#cccccc` / `#000000` · **13.08:1** | 4.5:1 |
| `--build` on `--page-bg` | `#164232` / `#f2ece1` · **9.61:1** | `#69d6a3` / `#0c1712` · **10.24:1** | `#39ff14` / `#000000` · **15.49:1** | 4.5:1 |
| `--build-ink` on `--build` | `#fbf8f2` / `#164232` · **10.65:1** | `#071f14` / `#69d6a3` · **9.67:1** | `#000000` / `#39ff14` · **15.49:1** | 4.5:1 |
| `--signal` on `--page-bg` | `#b53416` / `#f2ece1` · **5.15:1** | `#f36843` / `#0c1712` · **5.99:1** | `#ff7a59` / `#000000` · **8.18:1** | 4.5:1 |
| `--signal-ink` on `--signal` | `#ffffff` / `#b53416` · **6.06:1** | `#1a0803` / `#f36843` · **6.36:1** | `#000000` / `#ff7a59` · **8.18:1** | 4.5:1 |
| `--maintain-ink` on `--maintain` | `#ffffff` / `#8a5300` · **6.33:1** | `#1f1300` / `#f0b347` · **9.77:1** | `#000000` / `#ffd400` · **14.67:1** | 4.5:1 |
| `--danger-ink` on `--danger` | `#ffffff` / `#b52318` · **6.53:1** | `#1c0505` / `#f56a6a` · **6.66:1** | `#000000` / `#ff6b6b` · **7.57:1** | 4.5:1 |
| `--focus` on `--page-bg` | `#1e2420` / `#f2ece1` · **13.45:1** | `#eaece8` / `#0c1712` · **15.40:1** | `#ffffff` / `#000000` · **21.00:1** | 3.0:1 |
| `--focus` on `--surface` | `#1e2420` / `#fbf8f2` · **14.91:1** | `#eaece8` / `#13231c` · **13.75:1** | `#ffffff` / `#0a0a0a` · **19.80:1** | 3.0:1 |

## 4. Motion Tiers & Reduced Motion

- **Tier 1 (Surface shift):** `140ms ease` background/color transition on horizontal day strip tiles, nav tabs, and block cards.
- **Tier 2 (Seal stamp):** instant flat stamp placement with zero bounce or confetti particles.
- **Tier 3 (Entry skeleton):** subtle pulse cleared on first frame (`aria-busy="false"`).
- **`prefers-reduced-motion: reduce`:** all animations/transitions clamped to `0.01ms`.

## 5. Accessibility (WCAG 2.2 AA)

- Every nav item, day strip tile (`68px` tall), block card (`56px`), CTA (`54px`), Privacy link, and switcher link meets or exceeds `44px`.
- Neutral `--focus` outline (`2px solid`, `3px` offset) distinct from both deep forest and signal red-orange.
- Selected controls use solid fill + bold text with zero borders and zero checkmarks.
- `aria-live="polite"` announces Check/seal progress changes.
- Skeleton uses `aria-busy="true"`, `pointer-events: none`, and hides on first frame.
- Helper/trust copy is clearly separated below the entry button stack.

## 6. CSS Token Block

```css
html[data-direction="c"][data-theme="light"],
html[data-direction="c"][data-direction-surface="daylight"] {
  color-scheme: light;
  --page-bg: #f2ece1;
  --bg: #f2ece1;
  --header-bg: #f2ece1;
  --surface: #fbf8f2;
  --surface-2: #e7dfcf;
  --input-bg: #fbf8f2;
  --input-border: #7a7263;
  --text: #13261e;
  --text-soft: #2b4237;
  --mute: #4b5e54;
  --build: #164232;
  --build-ink: #fbf8f2;
  --signal: #b53416;
  --signal-ink: #ffffff;
  --maintain: #8a5300;
  --maintain-ink: #ffffff;
  --danger: #b52318;
  --danger-ink: #ffffff;
  --focus: #1e2420;
  --border: #cfc4ae;
  --rail: #cfc4ae;
  --dir-font-display: "Bricolage Grotesque", sans-serif;
  --dir-font-body: "Source Sans 3", system-ui, sans-serif;
}

html[data-direction="c"][data-theme="dark"]:not([data-direction-surface="daylight"]) {
  color-scheme: dark;
  --page-bg: #0c1712;
  --bg: #0c1712;
  --header-bg: #0c1712;
  --surface: #13231c;
  --surface-2: #1b3026;
  --input-bg: #0e1b15;
  --input-border: #385447;
  --text: #f1ece1;
  --text-soft: #ced7ce;
  --mute: #99aea2;
  --build: #69d6a3;
  --build-ink: #071f14;
  --signal: #f36843;
  --signal-ink: #1a0803;
  --maintain: #f0b347;
  --maintain-ink: #1f1300;
  --danger: #f56a6a;
  --danger-ink: #1c0505;
  --focus: #eaece8;
  --border: #284136;
  --rail: #284136;
}
```

## 7. Wireframe Notes (Mobile 390px & Desktop 1440px)

- **Entry:** Full-width top camp banner (`Locked-In | Training camp · Daylight board`), expressive poster headline, CTA stack + trust/Privacy, paired with daylight cue-line poster card and Carry/Rest seal mini-cards.
- **Today:** Masthead with Build/Rest + run + sealed total, scrollable **horizontal day strip** (`Mon 28 · Sealed`, `Tue 29 · Today`, etc.), oversized **poster One-Next stage** (small red-orange dot + `NEXT BLOCK`, `Bricolage Grotesque` title, cue line, full-width deep forest `Check` button), shame-free carry note if applicable, then clean flat block cards. Desktop uses a single-axis top camp banner with inline nav + centered `980px` poster canvas (no side rails).
- **Check:** Full remount via `toggle-block`, advances the stage to the next core block, updates `aria-live="polite"`.
- **Seal:** Warm bone overlay with flat signal red-orange `SEALED` stamp, `Day locked.`, core/day/total sealed/run readout, tomorrow's cue, `Share proof`, `Keep moving`.
- **Proof:** Hero poster count block (`Sealed days` oversized numeral + `Run`, `Workouts`, `Build / Rest`), followed by a **14-day poster wall** (2 cols mobile / 4 cols tablet / 7 cols desktop) where sealed & rest-sealed days flip to solid deep forest tiles. Optional Day 30 review + share card.
- **Nav:** Top camp banner wordmark + single semantic `<nav aria-label="Primary">` that sits inline in the banner on desktop (`>= 1024px`) and docks to the bottom edge on mobile (`< 1024px`), respecting `visibleTabs(state)`.

## 8. Borrowing Matrix Slice

| Reference | Borrowed DNA | Excluded |
|---|---|---|
| Mobbin (Layout) | Bottom tab bar on mobile `<= 5` with icon+label; clear empty/preview/past/sealed states | Competitor layouts, calendar-grid home |
| Territory Studio (Motion) | Purposeful state-change feedback only; tabular counters | Sci-fi HUD cosplay, glow effects |
| Teenage Engineering (Wildcard) | Restraint with one sparing signal stamp (`--signal`), physical board honesty | Orange product clone, tiny micro-type |

## 9. Anti-Sameness Check

- **Vs Tropes:** Daylight warm bone poster camp board stands completely apart from dark SaaS tools, fitness neon, and AI metric dashboards.
- **Vs Siblings:** Only daylight-first direction, only top camp banner + centered poster canvas on desktop, only horizontal poster day strip + typographic poster wall Proof.
- **Vs Registry:** New font pairing (`Bricolage Grotesque` + `Source Sans 3`), live-tool-first hero, single dominant `Check` key.
