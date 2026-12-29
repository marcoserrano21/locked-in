import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import { fileURLToPath } from "node:url";

// Minimal in-memory localStorage stub before importing store.js / theme.js.
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => { memStorage.set(k, String(v)); },
  removeItem: (k) => { memStorage.delete(k); },
  clear: () => { memStorage.clear(); },
};

// Allow Node to import Vite's `?raw` SVG assets and stub browser-only MuscleMap rendering.
module.registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".svg?raw")) {
      const text = fs.readFileSync(fileURLToPath(url.slice(0, -4)), "utf8");
      return {
        format: "module",
        shortCircuit: true,
        source: `export default ${JSON.stringify(text)};`,
      };
    }
    if (url.endsWith("/src/ui/MuscleMap.js")) {
      return {
        format: "module",
        shortCircuit: true,
        source: `
          export function renderMuscleMap() { return "<svg data-mock-map></svg>"; }
          export function renderMuscleThumb() { return ""; }
          export function renderMuscleGridIcon() { return ""; }
          export function renderHighlightBodyMap() { return "<svg data-mock-map></svg>"; }
          export function renderInteractiveBodyMap() { return "<svg data-mock-map></svg>"; }
        `,
      };
    }
    return nextLoad(url, context);
  },
});

const store = await import("../src/store.js");
const { renderNav } = await import("../src/ui/Nav.js");
const { renderStrangerEntry } = await import("../src/ui/Welcome.js");
const { renderProfile } = await import("../src/ui/Profile.js");
const { renderFreelance } = await import("../src/ui/Freelance.js");

const styleCss = fs.readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const mainJs = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const readSrc = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

function tokensFor(theme) {
  const blocks = [...styleCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find(([, sel]) =>
    theme === "dark"
      ? sel.includes('[data-theme="dark"]')
      : sel.trim() === `[data-theme="${theme}"]`
  );
  assert.ok(block, `${theme} theme block exists`);
  const tokens = {};
  for (const [, name, value] of block[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[name] = value.trim();
  }
  return tokens;
}

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function isNeutralHex(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return Math.max(r, g, b) - Math.min(r, g, b) <= 24;
}

test("theme and textSize persist across restartFromOnboarding, reload, loadMarcoDemo, and createProfile", () => {
  memStorage.clear();
  store.loadState();
  store.setThemeSetting("light");
  store.setTextSizeSetting("large");
  assert.equal(store.state.settings.theme, "light");
  assert.equal(store.state.settings.textSize, "large");

  // Restart wipes data but preserves accessibility prefs (theme + textSize).
  store.restartFromOnboarding();
  assert.equal(store.needsWelcome, true);
  assert.equal(store.state.settings.theme, "light");
  assert.equal(store.state.settings.textSize, "large");
  assert.equal(store.ui.theme, "light");

  // Reload reads persisted settings.theme as authoritative (no dark revert).
  store.loadState();
  assert.equal(store.state.settings.theme, "light");
  assert.equal(store.state.settings.textSize, "large");

  // Loading sample demo preserves active theme/textSize.
  store.loadMarcoDemo();
  assert.equal(store.state.preset, "marco");
  assert.equal(store.state.settings.theme, "light");
  assert.equal(store.state.settings.textSize, "large");

  // Creating a new profile preserves active theme/textSize.
  const id = store.createProfile("blank", "Second");
  assert.ok(id);
  assert.equal(store.state.settings.theme, "light");
  assert.equal(store.state.settings.textSize, "large");

  // Fresh boot honors stored theme key when no store exists yet.
  memStorage.clear();
  memStorage.set("marco-theme", "high");
  store.loadState();
  assert.equal(store.state.settings.theme, "high");
});

test("neutral --focus color (>=3:1) and AA placeholder contrast across dark, light, and high themes", () => {
  for (const theme of ["dark", "light", "high"]) {
    const t = tokensFor(theme);
    assert.match(t["--focus"], /^#[0-9a-f]{6}$/i, `${theme} --focus is hex`);
    assert.equal(isNeutralHex(t["--focus"]), true, `${theme} --focus (${t["--focus"]}) is neutral`);
    assert.notEqual(t["--focus"].toLowerCase(), t["--build"].toLowerCase(), `${theme} --focus is not --build`);

    for (const bgToken of ["--page-bg", "--surface", "--control-bg"]) {
      const c = ratio(t["--focus"], t[bgToken]);
      assert.ok(c >= 3.0, `${theme} --focus on ${bgToken} contrast ${c.toFixed(2)} >= 3.0`);
    }

    const ph = ratio(t["--input-placeholder"], t["--input-bg"]);
    assert.ok(ph >= 4.5, `${theme} --input-placeholder on --input-bg contrast ${ph.toFixed(2)} >= 4.5`);
  }

  assert.doesNotMatch(styleCss, /var\(--focus,\s*var\(--build\)\)/);
  assert.doesNotMatch(styleCss, /\.fitness-set-row\s+\.input:focus-visible\s*\{[^}]*--build/);
  assert.doesNotMatch(styleCss, /\.icon-btn:focus-visible\s*\{[^}]*--build/);
});

test("primary renderNav uses plain nav buttons with aria-current and fill+bold (no check indicator), not tablist", () => {
  const sampleState = { preset: "blank", settings: { appMode: "simple", displayName: "Alex" } };
  const html = renderNav("proof", sampleState);

  assert.match(html, /<nav class="nav-shell" aria-label="Primary">/);
  assert.doesNotMatch(html, /role="tablist"/);
  assert.doesNotMatch(html, /role="tab"/);
  assert.doesNotMatch(html, /aria-selected=/);

  assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
  assert.match(html, /class="nav-item is-active"[^>]*data-tab="proof"[^>]*aria-current="page"/);
  assert.doesNotMatch(html, /nav-check/);
  assert.doesNotMatch(html, /M5 13l4 4L19 7/);

  assert.doesNotMatch(styleCss, /\.segment-btn\.is-active::before/);
  assert.match(styleCss, /\.segment-btn\.is-active,\s*\.segment-btn\.accent\.is-active\s*\{[^}]*background:\s*var\(--control-selected-bg\);[^}]*font-weight:\s*700;/);
  assert.match(styleCss, /\.nav-item\.is-active\s*\{[^}]*background:\s*var\(--control-selected-bg\);[^}]*font-weight:\s*700;/);
  assert.match(styleCss, /\.date-cal-day\.is-selected\s*\{[^}]*font-weight:\s*700/);
});

test("interactive targets are >=44px across UI files and CSS", () => {
  const files = [
    "src/ui/Profile.js",
    "src/ui/Fitness.js",
    "src/ui/Freelance.js",
    "src/ui/Install.js",
    "src/ui/Today.js",
    "src/ui/fitness/WorkoutBuilderModal.js",
  ];
  for (const rel of files) {
    const src = readSrc(rel);
    assert.doesNotMatch(src, /!min-h-(?:9|10)\b/, `${rel} has no !min-h-9 or !min-h-10`);
    assert.doesNotMatch(src, /!h-(?:9|10)\b/, `${rel} has no !h-9 or !h-10`);
    assert.doesNotMatch(src, /!w-(?:9|10)\b/, `${rel} has no !w-9 or !w-10`);
  }

  assert.match(styleCss, /\.icon-btn-sm\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.stretch-check\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.segment-sm\s+\.segment-btn\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.app-toast-action\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.coach-strip-link\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.fitness-session-menu\s+button\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /\.date-cal-day\s*\{[^}]*min-height:\s*44px;/);
  assert.match(styleCss, /details\s*>\s*summary\s*\{[^}]*min-height:\s*44px;/);
});

test("entry 200% zoom and short landscape modal rules are present in style.css", () => {
  assert.match(styleCss, /\.entry-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  assert.match(styleCss, /@media \(max-width: 280px\)/);
  assert.match(styleCss, /@media \(max-height: 500px\)/);
});

test("main.js guards analytics inject on localhost and implements generic modal focus return", () => {
  assert.match(mainJs, /function shouldInjectAnalytics\(/);
  assert.match(mainJs, /if \(shouldInjectAnalytics\(\)\)\s*\{\s*inject\(\);\s*\}/);
  assert.match(mainJs, /host === "localhost"/);
  assert.match(mainJs, /host === "127\.0\.0\.1"/);
  assert.match(mainJs, /host === "::1"/);

  assert.match(mainJs, /function captureModalOpener\(/);
  assert.match(mainJs, /function restoreModalOpenerFocus\(/);
  assert.match(mainJs, /match\.open = true;/);
  assert.match(mainJs, /document\.addEventListener\("keydown",[\s\S]*handleEscapeKey/);
  assert.match(mainJs, /syncThemeAndTextSize\(state\)/);
});

test("headings hierarchy has no skipped levels on Entry, Profile, and Train active session", () => {
  const entryHtml = renderStrangerEntry();
  assert.equal((entryHtml.match(/<h1\b/g) || []).length, 1);
  assert.doesNotMatch(entryHtml, /<h[3-6]\b/);

  const profileHtml = renderProfile(
    {
      preset: "blank",
      challenge: { startDate: "2026-12-20", lengthDays: 30, status: "active" },
      settings: { displayName: "Alex", appMode: "simple", theme: "dark" },
      completions: {},
      fitnessLog: [],
    },
    {},
    []
  );
  assert.equal((profileHtml.match(/<h1\b/g) || []).length, 1);
  assert.doesNotMatch(profileHtml, /<h[3-6]\b/);

  const trainHtml = renderFreelance(
    {
      preset: "blank",
      settings: { appMode: "simple", welcomeFocus: "fitness" },
      fitnessSettings: { preferredUnit: "lb", equipmentAvailable: ["bodyweight"] },
      fitnessLog: [
        {
          id: "ws-1",
          date: new Date().toISOString().slice(0, 10),
          startedAt: new Date().toISOString(),
          exercises: [
            {
              id: "ex-1",
              name: "Push-Up",
              muscleGroup: "chest",
              sets: [{ id: "s1", weight: 0, reps: 10, done: false }],
            },
          ],
        },
      ],
    },
    { hustleView: "fitness", fitnessTab: "today" }
  );
  const levels = [...trainHtml.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  assert.equal(levels[0], 1);
  for (let i = 1; i < levels.length; i += 1) {
    assert.ok(levels[i] <= levels[i - 1] + 1, `heading jump from h${levels[i - 1]} to h${levels[i]}`);
  }
});
