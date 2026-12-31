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
          export const FRONT_MAP_GROUPS = { left: ["neck", "chest", "biceps", "abs", "adductors"], right: ["shoulders", "forearms", "abductors", "quads"] };
          export const BACK_MAP_GROUPS = { left: ["neck", "traps", "back", "glutes", "calves"], right: ["shoulders", "triceps", "forearms", "lower_back", "hamstrings"] };
          export const FRONT_GROUP_IDS = [...FRONT_MAP_GROUPS.left, ...FRONT_MAP_GROUPS.right];
          export const BACK_GROUP_IDS = [...BACK_MAP_GROUPS.left, ...BACK_MAP_GROUPS.right];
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
const { createToastController } = await import("../src/undo-timer.js");

const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const mainJs = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styleCss = fs.readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const muscleMapJs = fs.readFileSync(new URL("../src/ui/MuscleMap.js", import.meta.url), "utf8");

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
  assert.match(step1Empty, /Pick one, or Skip to use Both\./);
  assert.match(step1Empty, /data-action="welcome-next" data-step="2"[^>]*disabled|disabled[^>]*data-action="welcome-next" data-step="2"/);

  // Picking focus with empty name enables Continue immediately.
  const step1Ready = renderWelcomeModal({ welcomeStep: 1, welcomeName: "", welcomeFocus: "both" }, baseState);
  assert.doesNotMatch(step1Ready, /Pick one, or Skip to use Both/);
  assert.match(step1Ready, /aria-pressed="true"/);

  const step2NoDays = renderWelcomeModal({ welcomeStep: 2, setupBuildDays: [], setupBlockPreset: "morning" }, baseState);
  assert.match(step2NoDays, /Step 2 of 3/);
  assert.doesNotMatch(step2NoDays, /Setup · Step/);
  assert.equal((step2NoDays.match(/role="progressbar"/g) || []).length, 1);
  assert.match(step2NoDays, /Pick at least one build day\./);
  assert.match(step2NoDays, /data-action="welcome-skip-step" data-step="3"/);

  const step3NoGear = renderWelcomeModal({ welcomeStep: 3, welcomeEquipment: [] }, baseState);
  assert.match(step3NoGear, /Step 3 of 3/);
  assert.doesNotMatch(step3NoGear, /Setup · Step/);
  assert.equal((step3NoGear.match(/role="progressbar"/g) || []).length, 1);
  assert.match(step3NoGear, /Pick at least one equipment option\./);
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
  assert.equal(hashForTab("miles", fullBlank), "#today");
  assert.equal(hashForTab("miles", fullSample), "#today");

  assert.deepEqual(resolveHashRoute("#proof", simpleBlank).tab, "proof");
  assert.deepEqual(resolveHashRoute("#profile", simpleBlank).tab, "profile");
  assert.deepEqual(resolveHashRoute("#train", simpleBlank).tab, "freelance");
  assert.equal(resolveHashRoute("#privacy", simpleBlank).openPrivacy, true);
  assert.equal(resolveHashRoute("#fitness", simpleBlank).launchFitnessShortcut, true);

  assert.equal(resolveHashRoute("#money", fullBlank).tab, "today");
  assert.equal(resolveHashRoute("#money", fullBlank).redirected, true);
  assert.equal(resolveHashRoute("#miles", fullSample).tab, "today");
  assert.equal(resolveHashRoute("#miles", fullSample).redirected, true);
  assert.equal(resolveHashRoute("#hustle", fullBlank).tab, "freelance");
  assert.equal(resolveHashRoute("#hustle", fullBlank).canonicalHash, "#train");
  assert.equal(resolveHashRoute("#hustle", fullBlank).redirected, true);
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
  assert.match(privacyHtml, /Example data/);
  assert.doesNotMatch(privacyHtml, /\bSample\b/); // modal adds zero Sample mentions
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

test("toast updates use silent store path and avoid async full-app remounts", () => {
  let notifyCount = 0;
  const unsubscribe = store.subscribe(() => {
    notifyCount += 1;
  });

  try {
    store.setUiSilent({ toast: { message: "Starter day ready" } });
    assert.equal(notifyCount, 0);
    assert.equal(store.ui.toast?.message, "Starter day ready");

    store.setUi({ toast: { message: "Notify check" } });
    assert.equal(notifyCount, 1);

    // Reset counter and verify toastController transitions stay silent.
    notifyCount = 0;
    let patchCount = 0;
    let now = 0;
    let nextId = 1;
    const timers = new Map();
    const fireNext = () => {
      const entries = [...timers.entries()].sort((a, b) => a[1].at - b[1].at);
      if (!entries.length) return false;
      const [id, item] = entries[0];
      timers.delete(id);
      now = item.at;
      item.fn();
      return true;
    };

    const ctrl = createToastController({
      setToast: (toast) => {
        store.setUiSilent({ toast });
        patchCount += 1;
      },
      nowFn: () => now,
      setTimeoutFn: (fn, ms) => {
        const id = nextId++;
        timers.set(id, { fn, at: now + ms });
        return id;
      },
      clearTimeoutFn: (id) => {
        timers.delete(id);
      },
    });

    ctrl.showToast("Starter day ready. Tap Check on your first block.");
    assert.equal(notifyCount, 0);
    assert.equal(patchCount, 1);
    assert.equal(store.ui.toast?.message, "Starter day ready. Tap Check on your first block.");

    // Plain toast natural expiry clears silently.
    assert.equal(fireNext(), true);
    assert.equal(notifyCount, 0);
    assert.equal(patchCount, 2);
    assert.equal(store.ui.toast, null);

    // Undo toast + queued plain toast + both expiries stay silent.
    ctrl.offerUndo({ message: "Block removed", action: "app-undo", actionLabel: "Undo" });
    ctrl.showToast("Queued note");
    assert.equal(notifyCount, 0);
    assert.equal(patchCount, 3);
    assert.equal(store.ui.toast?.action, "app-undo");

    assert.equal(fireNext(), true);
    assert.equal(notifyCount, 0);
    assert.equal(patchCount, 4);
    assert.equal(store.ui.toast?.message, "Queued note");

    assert.equal(fireNext(), true);
    assert.equal(notifyCount, 0);
    assert.equal(patchCount, 5);
    assert.equal(store.ui.toast, null);
  } finally {
    unsubscribe();
  }

  // Static invariants preventing async full-app remounts and tooltip tap capture.
  const toastCtrlBlock = mainJs.match(/const toastController = createToastController\(\{[\s\S]*?\r?\n\}\);/);
  assert.ok(toastCtrlBlock, "toastController block exists in main.js");
  assert.match(toastCtrlBlock[0], /setUiSilent\(\{\s*toast\s*\}\)/);
  assert.match(toastCtrlBlock[0], /patchToastInPlace\(\)/);
  assert.doesNotMatch(toastCtrlBlock[0], /\bsetUi\(/);

  const installPromptBlock = mainJs.match(/window\.addEventListener\("beforeinstallprompt",[\s\S]*?\r?\n\}\);/);
  assert.ok(installPromptBlock, "beforeinstallprompt listener exists in main.js");
  assert.match(installPromptBlock[0], /patchTodayNudge\(/);
  assert.doesNotMatch(installPromptBlock[0], /\brender\(\)/);

  const openPreviewBlock = styleCss.match(/\.hybrid-preview\.is-open\s*\{[^}]*\}/);
  assert.ok(openPreviewBlock, ".hybrid-preview.is-open rule exists in style.css");
  assert.match(openPreviewBlock[0], /pointer-events:\s*none/);
  assert.doesNotMatch(openPreviewBlock[0], /pointer-events:\s*auto/);
});

test("body-map tokens stay readable across dark, light, and high themes without fade mask", () => {
  const blocks = [...styleCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const tokensFor = (theme) => {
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
  };
  const luminance = (hex) => {
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const [r, g, b] = channels.map((c) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (fg, bg) => {
    const a = luminance(fg);
    const b = luminance(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };

  const required = [
    "--muscle-muted",
    "--muscle-outline",
    "--muscle-stroke",
    "--muscle-selected-mid",
    "--muscle-selected-low",
  ];
  for (const theme of ["dark", "light", "high"]) {
    const t = tokensFor(theme);
    for (const name of required) assert.ok(t[name], `${theme} defines ${name}`);
    const contrast = ratio(t["--muscle-muted"], t["--control-bg"]);
    assert.ok(
      contrast >= 3.0,
      `${theme} --muscle-muted (${t["--muscle-muted"]}) on --control-bg (${t["--control-bg"]}) contrast ${contrast.toFixed(2)} >= 3.0`
    );
  }

  const scrollMaskBlock = styleCss.match(/\.muscle-grid-scroll\s*\{[^}]*\}/);
  assert.ok(scrollMaskBlock, ".muscle-grid-scroll rule exists in style.css");
  assert.doesNotMatch(scrollMaskBlock[0], /mask-image/);

  assert.match(muscleMapJs, /var\(--muscle-muted/);
  assert.match(muscleMapJs, /var\(--muscle-outline/);
  assert.match(muscleMapJs, /var\(--muscle-stroke/);
  assert.match(muscleMapJs, /var\(--build/);
});
