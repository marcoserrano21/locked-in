import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import { fileURLToPath } from "node:url";

// Minimal in-memory localStorage stub before importing store.js.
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
const { renderStrangerEntry, renderWelcomeModal, ONBOARDING_TOTAL_STEPS } = await import("../src/ui/Welcome.js");
const { renderToday } = await import("../src/ui/Today.js");
const { renderProfile } = await import("../src/ui/Profile.js");
const { renderPrivacyModal } = await import("../src/ui/Privacy.js");
const { renderWorkoutBuilderModal } = await import("../src/ui/fitness/WorkoutBuilderModal.js");
const { generateWorkoutPlan } = await import("../src/fitness-plan.js");
const { APPARATUS_NAME_RE, PPL_PRESETS } = await import("../src/fitness.js");
const { hashForTab, resolveHashRoute, buildHashUrl } = await import("../src/router.js");

const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const mainJs = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styleCss = fs.readFileSync(new URL("../src/style.css", import.meta.url), "utf8");

test("Stranger Entry renders promise, primary/secondary/fast-start CTAs, trust line, and Privacy", () => {
  const html = renderStrangerEntry();
  assert.match(html, /One next block/i);
  assert.match(html, /Check it/i);
  assert.match(html, /Seal the day/i);
  assert.match(html, /Proof, not vibes/i);

  assert.match(html, /class="btn btn-primary w-full" data-action="welcome-demo">See a sample day<\/button>/);
  assert.match(html, /data-action="welcome-start-setup">Start my day<\/button>/);
  assert.match(html, /data-action="welcome-just-start">Just start me<\/button>/);
  assert.match(html, /No account\. Data stays on this device\./);
  assert.match(html, /Sample day is clearly labeled/);
  assert.match(html, /data-action="open-privacy"/);
  assert.equal((html.match(/data-action="welcome-demo"/g) || []).length, 1);
  assert.equal((html.match(/data-action="welcome-start-setup"/g) || []).length, 1);
  assert.equal((html.match(/data-action="welcome-just-start"/g) || []).length, 1);
  assert.doesNotMatch(html, /marco-serrano|tesla|orlando|girlfriend|intertek/i);
});

test("isFirstTimeState distinguishes fresh blank profiles from returning, onboarded, or sample profiles", () => {
  const freshBlank = {
    preset: "blank",
    challenge: null,
    schedule: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
    completions: {},
    fitnessLog: [],
    uberLog: [],
    outreachLog: [],
    settings: { onboardingCompleted: false },
  };
  assert.equal(store.isFirstTimeState(freshBlank), true);
  assert.equal(store.isFirstTimeState({ ...freshBlank, preset: "marco" }), false);
  assert.equal(store.isFirstTimeState({ ...freshBlank, settings: { onboardingCompleted: true } }), false);
  assert.equal(store.isFirstTimeState({ ...freshBlank, challenge: { startDate: "2026-12-27" } }), false);
  assert.equal(store.isFirstTimeState({ ...freshBlank, schedule: { 0: [{ id: "b1", label: "Wake" }] } }), false);
  assert.equal(store.isFirstTimeState({ ...freshBlank, completions: { "2026-12-27": { b1: true } } }), false);
});

test("quickStartStarterDay skips landing wall, sets optional empty name, and renders Today with Check", () => {
  memStorage.clear();
  store.loadState();
  assert.equal(store.needsWelcome, true);

  const started = store.quickStartStarterDay();
  assert.equal(store.needsWelcome, false);
  assert.equal(started.preset, "blank");
  assert.equal(started.settings.onboardingCompleted, true);
  assert.equal(started.settings.displayName, "");
  assert.ok(started.challenge?.startDate);
  assert.ok((started.schedule["0"] || []).length >= 3);

  const todayHtml = renderToday(started, { tab: "today", todayMode: "track" });
  assert.match(todayHtml, /Check/);
  assert.doesNotMatch(todayHtml, /\bSample\b/);
});

test("3-step onboarding uses Step N of 3, one progress bar, Back arrow, optional name, Skip, and disabled reasons", () => {
  assert.equal(ONBOARDING_TOTAL_STEPS, 3);
  const baseState = store.defaultProfileData();

  const step1Empty = renderWelcomeModal({ welcomeStep: 1, welcomeName: "", welcomeFocus: null }, baseState);
  assert.match(step1Empty, /Step 1 of 3/);
  assert.doesNotMatch(step1Empty, /Setup · Step/);
  assert.equal((step1Empty.match(/role="progressbar"/g) || []).length, 1);
  assert.match(step1Empty, /data-action="welcome-back-entry"[^>]*><svg/);
  assert.match(step1Empty, /data-action="welcome-skip-step" data-step="2"/);
  assert.match(step1Empty, /id="welcome-name"[^>]*>/);
  assert.doesNotMatch(step1Empty, /id="welcome-name"[^>]*required/);
  assert.match(step1Empty, /Pick a focus to continue, or tap Skip\./);
  assert.match(step1Empty, /data-action="welcome-next" data-step="2"[^>]*disabled|disabled[^>]*data-action="welcome-next" data-step="2"/);

  // Picking focus with empty name enables Continue immediately.
  const step1Ready = renderWelcomeModal({ welcomeStep: 1, welcomeName: "", welcomeFocus: "both" }, baseState);
  assert.doesNotMatch(step1Ready, /Pick a focus to continue/);
  assert.match(step1Ready, /aria-pressed="true"/);

  const step2NoDays = renderWelcomeModal({ welcomeStep: 2, setupBuildDays: [], setupBlockPreset: "morning" }, baseState);
  assert.match(step2NoDays, /Step 2 of 3/);
  assert.doesNotMatch(step2NoDays, /Setup · Step/);
  assert.equal((step2NoDays.match(/role="progressbar"/g) || []).length, 1);
  assert.match(step2NoDays, /Pick at least one build day to continue\./);
  assert.match(step2NoDays, /data-action="welcome-skip-step" data-step="3"/);

  const step3NoGear = renderWelcomeModal({ welcomeStep: 3, welcomeEquipment: [] }, baseState);
  assert.match(step3NoGear, /Step 3 of 3/);
  assert.doesNotMatch(step3NoGear, /Setup · Step/);
  assert.equal((step3NoGear.match(/role="progressbar"/g) || []).length, 1);
  assert.match(step3NoGear, /Pick at least one equipment option to continue\./);
  assert.match(step3NoGear, /data-action="welcome-skip-step" data-step="finish"/);
});

test("finishOnboarding carries bodyweight-only gear to WorkoutBuilderModal and excludes Bench Dip and apparatus", () => {
  memStorage.clear();
  store.loadState();
  store.finishOnboarding({
    displayName: "",
    focus: "both",
    appMode: "simple",
    buildDays: [0, 1, 2],
    blockPreset: "morning",
    challengeLength: 30,
    equipmentAvailable: ["bodyweight"],
  });

  assert.equal(store.needsWelcome, false);
  assert.deepEqual(store.state.fitnessSettings.equipmentAvailable, ["bodyweight"]);
  assert.equal(store.state.fitnessSettings.prefsCaptured, true);

  const builderHtml = renderWorkoutBuilderModal({ selectedMuscleGroups: ["chest", "triceps"] }, store.state);
  assert.match(builderHtml, /Bodyweight only/);

  const plan = generateWorkoutPlan({
    selectedGroups: PPL_PRESETS.push,
    equipment: store.state.fitnessSettings.equipmentAvailable,
    experienceLevel: "beginner",
    splitType: "ppl",
    sessionMinutes: 60,
  });
  assert.ok(plan.length > 0);
  for (const ex of plan) {
    assert.notEqual(ex.name, "Bench Dip");
    assert.equal(APPARATUS_NAME_RE.test(ex.name), false, `unexpected apparatus move: ${ex.name}`);
  }
});

test("hash router maps tabs, handles Money/Miles visibility, deep links, invalid fallback, and guest query", () => {
  const simpleBlank = { preset: "blank", settings: { appMode: "simple" } };
  const fullBlank = { preset: "blank", settings: { appMode: "full" } };
  const fullSample = { preset: "marco", settings: { appMode: "full" } };

  assert.equal(hashForTab("today", simpleBlank), "#today");
  assert.equal(hashForTab("freelance", simpleBlank), "#train");
  assert.equal(hashForTab("proof", simpleBlank), "#proof");
  assert.equal(hashForTab("profile", simpleBlank), "#profile");
  assert.equal(hashForTab("miles", simpleBlank), "#today");
  assert.equal(hashForTab("miles", fullBlank), "#money");
  assert.equal(hashForTab("miles", fullSample), "#miles");

  assert.deepEqual(resolveHashRoute("#proof", simpleBlank).tab, "proof");
  assert.deepEqual(resolveHashRoute("#profile", simpleBlank).tab, "profile");
  assert.deepEqual(resolveHashRoute("#train", simpleBlank).tab, "freelance");
  assert.equal(resolveHashRoute("#privacy", simpleBlank).openPrivacy, true);
  assert.equal(resolveHashRoute("#fitness", simpleBlank).launchFitnessShortcut, true);

  assert.equal(resolveHashRoute("#money", fullBlank).tab, "miles");
  assert.equal(resolveHashRoute("#money", simpleBlank).valid, false);
  assert.equal(resolveHashRoute("#money", simpleBlank).canonicalHash, "#today");
  assert.equal(resolveHashRoute("#does-not-exist", fullBlank).valid, false);
  assert.equal(resolveHashRoute("#does-not-exist", fullBlank).canonicalHash, "#today");

  assert.equal(buildHashUrl({ pathname: "/", search: "?guest=beta-04" }, "#proof"), "/?guest=beta-04#proof");
  assert.equal(buildHashUrl({ pathname: "/app", search: "?guest=beta-10" }, "profile"), "/app?guest=beta-10#profile");
});

test("Privacy content matches main.js analytics, is linked from Entry + Profile, and index.html has meta/OG tags", () => {
  assert.match(mainJs, /import\s*\{\s*inject\s*\}\s*from\s*"@vercel\/analytics"/);
  assert.match(mainJs, /\binject\(\);/);

  const privacyHtml = renderPrivacyModal({ fromEntry: true });
  assert.match(privacyHtml, /stored in this browser on this device/i);
  assert.match(privacyHtml, /Vercel Web Analytics counts page views in aggregate/i);
  assert.match(privacyHtml, /blocks, workouts, logs, and notes are not sent/i);
  assert.match(privacyHtml, /No ad trackers/i);
  assert.doesNotMatch(privacyHtml, /src\/main\.js|@vercel\/analytics|\?guest=|localStorage/i);
  assert.match(privacyHtml, /No account/i);
  assert.match(privacyHtml, /Export JSON backup/);
  assert.match(privacyHtml, /Import JSON backup/);
  assert.match(privacyHtml, /Reset app/);
  assert.match(privacyHtml, /Sample/);
  assert.doesNotMatch(privacyHtml, /@[a-z0-9.-]+\.[a-z]{2,}/i);

  const privacyModalHtml = renderPrivacyModal();
  assert.match(privacyModalHtml, /class="modal-backdrop privacy-modal-backdrop/);
  assert.match(privacyModalHtml, /class="modal-sheet modal-scroll-body privacy-modal/);
  assert.match(privacyModalHtml, /class="modal-scroll-inner scroll-touch/);
  assert.match(privacyModalHtml, /data-action="close-modal"[^>]*>\s*Close\s*<\/button>/);

  const blankProfileHtml = renderProfile(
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
  assert.match(blankProfileHtml, /data-action="open-privacy"/);
  assert.doesNotMatch(blankProfileHtml, /\bSample\b/);

  assert.match(indexHtml, /<meta\s+name="description"/i);
  assert.match(indexHtml, /<link\s+rel="canonical"\s+href="https:\/\/locked-in-marco\.vercel\.app\/"/i);
  assert.match(indexHtml, /property="og:title"/i);
  assert.match(indexHtml, /property="og:description"/i);
  assert.match(indexHtml, /property="og:url"\s+content="https:\/\/locked-in-marco\.vercel\.app\/"/i);
  assert.match(indexHtml, /property="og:image"/i);
  assert.match(indexHtml, /name="twitter:card"/i);
  assert.match(indexHtml, /name="twitter:title"/i);
  assert.match(indexHtml, /name="twitter:description"/i);
});

test("desktop layout styles widen shell at >= 1024px with left nav rail and side context", () => {
  assert.match(styleCss, /@media \(min-width: 1024px\)/);
  const desktopStart = styleCss.indexOf("@media (min-width: 1024px)");
  const desktopEnd = styleCss.indexOf("@media (min-width: 1280px)", desktopStart);
  const desktopCss = styleCss.slice(desktopStart, desktopEnd === -1 ? undefined : desktopEnd);

  assert.match(desktopCss, /\.app-shell\s*\{[^}]*grid-template-columns:/);
  assert.match(desktopCss, /\.desktop-rail\s*\{[^}]*display:\s*flex/);
  assert.match(desktopCss, /\.nav-shell\s*\{[^}]*position:\s*sticky/);
  assert.match(desktopCss, /\.app-main \.page-header\s*\{[^}]*background:\s*transparent/);
  assert.match(desktopCss, /\.app-main \.stats-inline\s*\{[^}]*background:\s*transparent/);

  assert.match(styleCss, /\.privacy-modal-backdrop\s*\{[^}]*var\(--nav-h\)[^}]*env\(safe-area-inset-bottom/);
  assert.match(styleCss, /\.modal-sheet\.modal-scroll-body\.privacy-modal\s*\{[^}]*max-height:[^}]*100dvh[^}]*var\(--nav-h\)[^}]*env\(safe-area-inset-bottom/);
});
