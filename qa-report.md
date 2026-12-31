# Locked-In QA report

## Lane 6 P1: muscle picker chip-row shift + focus steal — fixed 2026-12-31 12:16 AM EST

Base: `b5cbbe4` (Locked-In C Lane6 fixes). No push, merge, deploy, deletions, or new dependencies.

### Defect

In the workout-builder muscle picker, the selected-chip row only rendered
when at least one group was selected. The first select inserted the row
(44px chip + 12px margin) and shifted every labelled cell below it by
dy +56; deselecting the last group removed it and shifted them back.
The structural insert also forced a full remount, and focus restore matched
only `data-action` + `data-group`, which the SVG map rect, the chip, and the
labelled cell all share — so the first DOM match (the map rect) stole focus
from the tapped cell or chip.

### Fix

- `src/ui/fitness/MuscleGroupPicker.js`: the chip row
  (`.muscle-selected-row`) always renders as a reserved slot; cells and
  chips carry `data-pick-source="cell"` / `"chip"`.
- `src/style.css`: `.muscle-selected-row { min-height: 44px; }` holds one
  chip row open whether empty or filled. No border or outline on the slot.
- `src/ui/MuscleMap.js`: hit rects carry `data-pick-source="map"` and
  `data-pick-lobe` so the exact tapped lobe is identifiable.
- `src/main.js`: `focusMusclePickControl(source, group, lobe)` refocuses the
  exact tapped control after toggle (a tap does not focus a button on every
  platform, so capture/restore alone is not enough). A deselected chip
  unmounts, so it falls back to the same group's labelled cell.
  `restoreFocus` got the same same-group cell fallback instead of the
  generic first-action match.

Microcopy unchanged ("Tap a region to add or remove it. Calves live on
Back.", section labels). Selected state stays fill-only: selected cell and
chip computed border is `1px rgba(0,0,0,0)`, same width as the neutral
sibling border `1px rgb(40,65,54)` — zero accent borders, zero bounds change.

### Measured proof (Playwright, production build via vite preview)

Bounds of every `.muscle-pick-cell` (including siblings), modal + window
scroll, chip-row height, and `document.activeElement` captured immediately
before and after each interaction. Mobile 390x844 touch tap, desktop
1440x900 mouse click, plus keyboard Enter on cell and map rect.

Before (`b5cbbe4`): 26/50 checks passed.

- Click/tap select chest: maxDy = 56 on all cells, focus = SVG `rect.muscle-hit` chest.
- Click/tap deselect last group: maxDy = 56, focus = rect.
- Enter select/deselect quads cell: maxDy = 56 both ways, focus = rect.
- Chip deselect: focus = rect for that group.
- Same on mobile and desktop. Scroll was already stable.

After: 50/50 checks passed, mobile and desktop.

- Chip row height 44 -> 44 on every step (select first, select second,
  chip-deselect, deselect last, Enter select/deselect, map Enter).
- Every cell maxDx = 0, maxDy = 0, sizes unchanged, including siblings.
- Modal scroll and window scroll identical before/after every step
  (e.g. mobile modal 632 -> 632, desktop 613 -> 613).
- Focus after click/tap select and deselect: the exact labelled cell
  (`button.muscle-pick-cell`, correct `data-group`, `aria-pressed` flipped).
- Focus after Enter on a cell: that cell. After Enter on the map rect:
  that rect. After chip deselect: the same group's labelled cell.
- Zero page errors on both viewports.

Known limit: the reserved slot holds one chip row. Selecting enough groups
to wrap chips onto a second row still grows the panel by one row; that is
the instructed min-height-slot behavior, not the 0-to-1 defect.

### Tests and screenshots

- `npm test`: 100/100 pass, including 2 new Lane 6 P1 tests in
  `tests/lane6-fixes.test.js` (reserved slot unconditional + min-height +
  no border/outline + microcopy; pick-source identity + focus restore).
- `npm run build`: clean.
- Screenshots: `qa-screenshots/muscle-picker-mobile-2026-12-31.png`,
  `qa-screenshots/muscle-picker-desktop-2026-12-31.png` (chest selected,
  chip in reserved row, focus on chest cell).

## Lane 6 final P1s: chip-row wrap shift + map-tap focus group — fixed 2026-12-31 12:24 AM EST

Base: `3876cf5`. No push, merge, deploy, deletions, or new dependencies.
Supersedes the "Known limit" above.

### Defects (Lane 6 final re-measure @ 3876cf5)
1. Reserved chip slot held one row; wrapping to a second row shifted all
   16 cells dy +50 (mobile 5th/8th/11th/14th group, desktop 7th/12th),
   dy -50 deselecting back across each boundary.
2. Pointer tap at chest rect centre toggled chest (nearest-lobe) but focus
   restored to the overlapped topmost rect's group (neck, aria-pressed
   false); Enter next added neck instead of deselecting chest.

### Fix
- Chip slot is now fixed-height internal horizontal scroll:
  `flex-nowrap justify-start`, `.muscle-selected-row { height/min/max-height:
  44px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
  scroll-padding-inline: 12px; overscroll-behavior-x: contain; }`,
  `::-webkit-scrollbar { display: none }`, chips `flex: 0 0 auto;
  white-space: nowrap`. No visible scrollbar on mobile or desktop; swipe
  or tab, cut-off chip at the edge is the affordance. justify-start so
  overflow never clips on the left. Slot carries no border/outline.
- Accessible: slot is `role="group" aria-label="Selected muscle groups"`;
  chips carry `aria-label="Remove <group>"`; chip focus ring is a neutral
  inset shadow (an offset outline would be clipped by the slot overflow);
  keyboard Tab to a half-cut chip scrolls it fully into the slot
  (`:focus-visible`-only focusin handler adjusting only the slot's
  scrollLeft, so taps never move the chip under the finger and
  cells/modal/window never move). Slot scrollLeft is preserved across the
  toggle re-render so chips do not jump back to the start.
- Map focus: nearest-lobe resolution now captures group AND lobe;
  `focusMusclePickControl(pickSource, group, resolvedLobe)` uses the
  resolved values, never the tapped element's. Focus is never parked on an
  aria-hidden second lobe; it falls back to the same group's tabbable
  lobe 0.

### Measured proof (Playwright, production build via vite preview)
Script + raw: full-build `lane6-final2-tmp/measure.mjs` /
`measure-out.json`; screenshots `mobile390-all16-selected.png`,
`desktop1440-all16-selected.png`, `*-map-tap-focus.png` (eye-checked:
single chip row, cut-off chip affordance, no scrollbar, chest painted).
390x844 touch + 1440x900 mouse. Every toggle measured all 16 cells'
bounds, chip-row height/y/scroll, modal scroll, window scroll, doc height,
overflow-x, and `document.activeElement`. 166/166 checks, 0 console/page
errors, 74 toggle measurements, max |dx| = max |dy| = 0:
- Add 0->16 via cells and chip-deselect 16->0, both widths: every step
  0/16 cells moved, chip row 44px at same y, dModalY/dWinY/dDocH 0,
  overflow-x 0, focus on the exact tapped cell (add) / same group's cell
  (chip deselect). Old wrap boundaries included (mobile 4->5, 7->8,
  10->11, 13->14; desktop 6->7, 11->12): slot scrollWidth grows
  (mobile 279->1240 at 16, clientWidth 279; desktop 441->1240, clientWidth
  441), height stays 44, all 16 chips one row, each 44px tall.
- Map tap chest lobe-0 centre (topmost element = neck, both widths):
  chips [chest], focus `rect/map/chest` lobe 0, aria-label "chest",
  aria-pressed true. Enter next: chips [] (chest deselected, no neck),
  focus still chest pressed false. Same for chest lobe-1 centre tap:
  selects chest, focus chest lobe 0 (not the aria-hidden lobe), Enter
  deselects chest. Bounds/scroll zero-delta throughout.
- Cell Enter select + chip Enter deselect: zero-delta, focus exact.
- Tab through 8 chips: every chip ends fully inside the slot with the
  inset focus ring (`rgb(30,36,32) 0 0 0 2px inset`), slot scrollLeft
  advancing (mobile 0->51->238->309); focusing the last of 16 chips
  scrolls the slot (mobile scrollLeft 961, desktop 799), chip inside.
- Accent borders with selection active, both widths: 0 asymmetric >=2px,
  0 multi-colour, 0 inset stripes.

### Tests
- `npm test`: 100/100 pass (Lane 6 tests updated: nowrap/fixed-height/
  internal-scroll/no-scrollbar/inset-ring/aria; resolved group+lobe focus,
  no `tappedGroup`, aria-hidden lobe guard, slot scroll preservation,
  keyboard chip scroll).
- `npm run build`: clean.

Honest limits: headless Chromium only; real device / screen reader /
forced-colors not done. Live reference screenshots still owed by parent.
No push/merge/deploy until Marco approves the preview.

## Modal footers + muscle picker — fixed 2026-12-31 01:42 AM EST

Base: `30da027`. Builder: Antigravity local (named exception: remote does not
mount local folders, no --print), model `gemini-pro-orchestrator` verified via
`agy models`; quota at dispatch Gemini weekly 87% / 5-hour 56% remaining.
Iggy rendered QA + repairs. No push, merge, deploy, deletions, or new deps.

### Defects
Whole-sheet scroll put footer buttons below the fold; direction backdrop
56px top padding + 88dvh sheet pushed footers off-screen; Cancel/Close were
header-only in AddExercise/WorkoutDetail/FitnessPrefs/WorkoutBuilder/Privacy,
Tips had no Close; Escape/focus-trap ignored celebrate, workout completion,
exercise menu, welcome, commit; muscle presets were split-dependent with no
search, Clear all, or count+names summary; map hit rects ~37px on short screens.

### Fix
One frame for every dialog/sheet/menu/celebrate/date-picker: modal-head /
modal-body (sole scroll surface) / pinned modal-footer with outcome labels
(Cancel/Back/Close/Done/Continue/Save · N), safe-area backdrop padding, sheet
max-height 100% of backdrop, aria-labelledby titles, focus trap + opener
return + Escape for all surfaces (welcome/commit Escape = Back). DatePicker
is a bottom sheet with Close|Today, day cells >=44px at 320+.
Muscle picker: unified Push/Pull/Legs/Upper/Full presets (exact-set
aria-pressed), search/filter, Clear all, reserved-height "N selected: names"
summary, Front/Back, map+list+chips+summary+Save synced both ways, map hit
61px rendered at 320 (HIT_SIZE 144, width-driven map), sticky toolbar only
on tall viewports so short screens give the map the full body height.

### Proof
- `npm test` 105/105 (new tests/modal-muscle-fix.test.js), `npm run build` clean.
- Rendered QA (Playwright, production build): 840/840 + 52/52 checks, 0 page
  errors — every modal footer inside viewport with >=44px labelled buttons at
  320x568 / 390x844 / 768x1024 / 1440x900; muscle preset/search/clear/map-tap/
  cell-toggle sync, focus and zero-jitter bounds/scroll measured.
- Evidence: audits/locked-in-redesign-2026-12-30/modal-muscle-fix/
  (107 screenshots, qa.mjs/qa-extra.mjs/tour.mjs, modal-muscle-tour-1x.mp4
  31.6s 1x H.264 faststart).
