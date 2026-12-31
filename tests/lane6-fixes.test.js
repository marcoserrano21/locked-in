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

test("Lane6: train title always Train, plain microcopy, proof empty, toast slot", () => {
  const freelance = read("src/ui/Freelance.js");
  assert.match(freelance, /<h1 class="display">Train<\/h1>/);
  assert.doesNotMatch(freelance, /Weekly flow|4-week ramp/);
  assert.doesNotMatch(read("src/hustle-packs.js"), /in progress\+|replies\+/);
  const c = read("src/directions/c.js");
  assert.match(c, /No sealed days yet\./);
  assert.match(c, /data-toast-slot/);
  assert.doesNotMatch(read("src/ui/Privacy.js"), /\bSample\b/);
});

test("Lane6 P1: muscle picker chip row is a reserved slot, zero shift on select/deselect", () => {
  const picker = read("src/ui/fitness/MuscleGroupPicker.js");
  assert.match(picker, /class="muscle-selected-row flex flex-nowrap justify-start gap-2"/);
  assert.doesNotMatch(picker, /flex-wrap/);
  assert.doesNotMatch(picker, /selected\.length\s*\?/);
  assert.match(picker, /role="group" aria-label="Selected muscle groups"/);
  assert.match(picker, /aria-label="Remove \$\{escapeHtml\(muscleLabel\(id\)\)\}"/);
  const css = read("src/style.css");
  const row = css.match(/\.muscle-selected-row \{([^}]*)\}/);
  assert.ok(row, "muscle-selected-row rule exists");
  assert.match(row[1], /height: 44px/);
  assert.match(row[1], /max-height: 44px/);
  assert.match(row[1], /overflow-x: auto/);
  assert.match(row[1], /overflow-y: hidden/);
  assert.match(row[1], /scrollbar-width: none/);
  assert.match(css, /\.muscle-selected-row::-webkit-scrollbar \{\s*display: none;/);
  assert.match(css, /\.muscle-selected-row \.chip \{\s*flex: 0 0 auto;\s*white-space: nowrap;/);
  assert.match(css, /\.muscle-selected-row \.chip:focus-visible \{\s*outline: none;\s*box-shadow: inset 0 0 0 2px var\(--focus\);/);
  assert.doesNotMatch(row[1], /border|outline/);
  assert.match(picker, /Tap a region or label\. Calves live on Back\./);
  assert.match(picker, /Main muscle groups/);
  assert.match(picker, /Accessory muscle groups/);
});

test("Lane6 P1: muscle picker uses anatomical dilated paths, flanking labels, and in-place patch", () => {
  const picker = read("src/ui/fitness/MuscleGroupPicker.js");
  assert.match(picker, /data-pick-source="cell"/);
  assert.match(picker, /data-pick-source="chip"/);
  assert.match(picker, /data-pick-source="map-label"/);
  assert.match(picker, /export function patchMusclePicker/);
  const muscle = read("src/ui/MuscleMap.js");
  assert.match(muscle, /muscle-hit-dilated/);
  assert.match(muscle, /muscle-hit-exact/);
  assert.doesNotMatch(muscle, /HIT_CENTRES|HIT_SIZE/);
  assert.match(muscle, /setAttribute\("data-pick-source", "map"\)/);
  const main = read("src/main.js");
  assert.match(main, /preferMusclePickerPatch = true/);
  assert.match(main, /patchMusclePicker\(app, ui, state\)/);
  assert.doesNotMatch(main, /data-cx|data-cy|tappedGroup/);
  assert.match(main, /el\?\.dataset\?\.pickSource === "chip" && el\.matches\?\.\(":focus-visible"\)/);
});

test("Lane6: segment targets and dilated anatomical muscle hit paths", () => {
  assert.match(read("src/directions/daylight.css"), /\.segment-btn \{ min-width: 44px; \}/);
  const muscle = read("src/ui/MuscleMap.js");
  assert.match(muscle, /DILATED_STROKE_WIDTH = "120"/);
  assert.match(muscle, /muscle-hit-dilated/);
  assert.match(muscle, /muscle-hit-exact/);
});
