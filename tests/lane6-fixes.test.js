import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("Lane6: theme buttons do not carry data-theme (would rescope theme vars onto the button)", () => {
  const profile = read("src/ui/Profile.js");
  assert.match(profile, /data-action="set-theme" data-theme-value=/);
  assert.doesNotMatch(profile, /data-action="set-theme" data-theme=/);
  assert.match(read("src/main.js"), /t\.dataset\.themeValue/);
});

test("Lane6: entry hero media, load skeleton, no external fonts", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /fonts\.googleapis\.com/);
  assert.match(html, /id="app-splash"[^>]*aria-busy="true"[^>]*data-skeleton="today"/);
  assert.match(html, /splash-rows/);
  assert.match(html, /prefers-reduced-motion: reduce[\s\S]*\.splash-bar \{ animation: none/);
  assert.ok(fs.existsSync(path.join(root, "src/directions/daylight-camp-hero-data.js")));
  assert.match(read("src/directions/c.js"), /DAYLIGHT_CAMP_HERO_SRC/);
  assert.doesNotMatch(read("src/directions/c.js"), /\/assets\/daylight-camp-hero\.jpg/);
  assert.match(read("src/directions/daylight-camp-hero-data.js"), /data:image\/jpeg;base64,/);
});

test("Lane6: hustle title follows view, plain microcopy, proof empty, toast slot", () => {
  const freelance = read("src/ui/Freelance.js");
  assert.match(freelance, /view === "fitness" \? "Fitness" : "Hustle"/);
  assert.doesNotMatch(freelance, /Weekly flow|4-week ramp/);
  assert.doesNotMatch(read("src/hustle-packs.js"), /in progress\+|replies\+/);
  const c = read("src/directions/c.js");
  assert.match(c, /No sealed days yet\./);
  assert.match(c, /data-toast-slot/);
  assert.doesNotMatch(read("src/ui/Privacy.js"), /\bSample\b/);
});

test("Lane6 P1: muscle picker chip row is a reserved slot, zero shift on select/deselect", () => {
  const picker = read("src/ui/fitness/MuscleGroupPicker.js");
  // Row always renders; it must not be conditional on selection count,
  // or the first select inserts it and shifts every cell below by 56px.
  // Nowrap + justify-start: chips scroll inside the fixed-height slot
  // instead of wrapping to a second row (dy+50 at the 5th group mobile)
  // or clipping on the left.
  assert.match(picker, /class="muscle-selected-row mt-3 flex flex-nowrap justify-start gap-1\.5"/);
  assert.doesNotMatch(picker, /flex-wrap/);
  assert.doesNotMatch(picker, /selected\.length\s*\?/);
  // Accessible: labelled group, each chip names its remove action.
  assert.match(picker, /role="group" aria-label="Selected muscle groups"/);
  assert.match(picker, /aria-label="Remove \$\{escapeHtml\(id\.replace/);
  const css = read("src/style.css");
  const row = css.match(/\.muscle-selected-row \{([^}]*)\}/);
  assert.ok(row, "muscle-selected-row rule exists");
  // Fixed height at every count 0-16, internal horizontal scroll only,
  // no visible scrollbar, no vertical growth.
  assert.match(row[1], /height: 44px/);
  assert.match(row[1], /max-height: 44px/);
  assert.match(row[1], /overflow-x: auto/);
  assert.match(row[1], /overflow-y: hidden/);
  assert.match(row[1], /scrollbar-width: none/);
  assert.match(css, /\.muscle-selected-row::-webkit-scrollbar \{\s*display: none;/);
  assert.match(css, /\.muscle-selected-row \.chip \{\s*flex: 0 0 auto;\s*white-space: nowrap;/);
  // Focus ring is inset so the slot's overflow cannot clip it.
  assert.match(css, /\.muscle-selected-row \.chip:focus-visible \{\s*outline: none;\s*box-shadow: inset 0 0 0 2px var\(--focus\);/);
  // Zero accent borders: the reserved slot carries no border or outline.
  assert.doesNotMatch(row[1], /border|outline/);
  // Microcopy preserved.
  assert.match(picker, /Tap a region to add or remove it\. Calves live on Back\./);
  assert.match(picker, /Main muscle groups/);
  assert.match(picker, /Accessory muscle groups/);
});

test("Lane6 P1: muscle picker focus returns to the exact tapped control", () => {
  const picker = read("src/ui/fitness/MuscleGroupPicker.js");
  // Cell, chip, and map rect share data-action + data-group, so each needs
  // a distinct pick source or focus restore matches the SVG rect first.
  assert.match(picker, /data-pick-source="cell"/);
  assert.match(picker, /data-pick-source="chip"/);
  const muscle = read("src/ui/MuscleMap.js");
  assert.match(muscle, /setAttribute\("data-pick-source", "map"\)/);
  assert.match(muscle, /setAttribute\("data-pick-lobe", String\(i\)\)/);
  const main = read("src/main.js");
  assert.match(main, /function focusMusclePickControl\(source, group, lobe = null\)/);
  // Focus restore gets the resolved nearest-lobe group/lobe, never the
  // overlapped tapped element's group (chest tap, neck rect on top: Enter
  // after the tap must deselect chest, not add neck).
  assert.match(main, /best = \{ d, group: hit\.dataset\.group, lobe: hit\.dataset\.pickLobe \?\? null \}/);
  assert.match(main, /resolvedLobe = best\.lobe/);
  assert.match(main, /focusMusclePickControl\(pickSource, group, resolvedLobe\)/);
  assert.doesNotMatch(main, /tappedGroup/);
  // Never park focus on an aria-hidden second lobe.
  assert.match(main, /exactLobeEl\.getAttribute\("aria-hidden"\) !== "true"/);
  // Chip slot internal scroll survives the re-render.
  assert.match(main, /restoreMusclePickerScroll\(modalTop, chipRowScroll\)/);
  // Keyboard Tab to a half-cut chip scrolls it fully into the slot
  // (focus-visible only, so taps never move the chip under the finger).
  assert.match(main, /el\?\.dataset\?\.pickSource === "chip" && el\.matches\?\.\(":focus-visible"\)/);
  // Deselected chip unmounts: restore falls back to the same group's cell.
  assert.match(main, /snap\.action === "toggle-muscle-group" && snap\.dataset\?\.group/);
  assert.match(main, /\[data-pick-source="cell"\]/);
});

test("Lane6: segment targets and muscle hit rects", () => {
  assert.match(read("src/directions/daylight.css"), /\.segment-btn \{ min-width: 44px; \}/);
  const muscle = read("src/ui/MuscleMap.js");
  assert.match(muscle, /muscle-hit/);
  assert.match(muscle, /HIT_SIZE = 144/);
});
