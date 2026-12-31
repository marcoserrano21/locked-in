import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import { fileURLToPath } from "node:url";

// Allow Node to import Vite's `?raw` SVG assets and stub browser-only DOMParser SVG painting.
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

const { workBlocksForShift, offDayBlocks } = await import("../src/work.js");
const { HUSTLE_PACKS } = await import("../src/hustle-packs.js");
const { defaultProfileData, scrubLegacySampleProfile } = await import("../src/store.js");
const { renderToday } = await import("../src/ui/Today.js");
const { renderFreelance } = await import("../src/ui/Freelance.js");
const { renderMiles } = await import("../src/ui/Miles.js");
const { renderProof } = await import("../src/ui/Proof.js");
const { renderProfile, profileAppModeCopy } = await import("../src/ui/Profile.js");
const { tabLabelFor } = await import("../src/ui/Nav.js");
const { renderWorkoutBuilderModal } = await import("../src/ui/fitness/WorkoutBuilderModal.js");
const { UNDO_TOAST_MS, PLAIN_TOAST_MS, createUndoTimer, createToastController } = await import("../src/undo-timer.js");

const BANNED_STRINGS = [
  "girlfriend",
  "tesla",
  "family video call",
  "family call",
  "messy operations",
  "marco-serrano",
  "orlando",
  "demo drive hub",
  "intertek",
  "full sail",
  "fedex",
  "step dad",
  "little sister",
  "model 3",
  "after energy",
  "workout with coworker",
];

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(new URL(`../${relPath}`, import.meta.url), "utf8"));
}

function makeSampleState(overrides = {}) {
  return {
    ...defaultProfileData(),
    preset: "marco",
    ...overrides,
  };
}

function makeBlankState(overrides = {}) {
  return {
    challenge: { startDate: "2026-12-20", lengthDays: 30, status: "active" },
    preset: "blank",
    schedule: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
    dateSchedules: {},
    workOverrides: {},
    completions: {},
    uberLog: [],
    outreachLog: [],
    events: [],
    celebrations: {},
    hustleChecks: {},
    day30Answers: {},
    day30Questions: ["Question 1?"],
    scheduleEdits: [],
    fitnessLog: [],
    fitnessSettings: {
      preferredUnit: "lb",
      equipmentAvailable: ["bodyweight"],
      experienceLevel: "beginner",
      splitType: "ppl",
      sessionMinutes: 60,
      prefsCaptured: true,
    },
    settings: {
      displayName: "Alex",
      bio: "",
      appMode: "full",
      theme: "dark",
      textSize: "default",
      moneyLabel: "Side income",
      uberCap: 40,
      uberSoftStop: 30,
      lastBackupAt: null,
      backupNudgeDismissed: false,
      installTipDismissed: false,
      hustlePlaybook: null,
    },
    ...overrides,
  };
}

function assertNoBannedStrings(label, value) {
  const hay = (typeof value === "string" ? value : JSON.stringify(value)).toLowerCase();
  for (const term of BANNED_STRINGS) {
    assert.equal(hay.includes(term), false, `${label} must not contain "${term}"`);
  }
}

test("sample seeds, packs, shifts, and rendered sample surfaces contain no banned personal strings", () => {
  const scheduleSeed = readJson("content/schedule.seed.json");
  const challengeSeed = readJson("content/challenge.json");
  const playbookSeed = readJson("content/freelance.playbook.json");
  const eventsSeed = readJson("content/events.seed.json");
  const sample = makeSampleState();

  assertNoBannedStrings("content/schedule.seed.json", scheduleSeed);
  assertNoBannedStrings("content/challenge.json", challengeSeed);
  assertNoBannedStrings("content/freelance.playbook.json", playbookSeed);
  assertNoBannedStrings("content/events.seed.json", eventsSeed);
  assertNoBannedStrings("HUSTLE_PACKS", HUSTLE_PACKS);
  assertNoBannedStrings("workBlocksForShift(sample)", workBlocksForShift("2026-12-27", "9:00 AM", "5:00 PM", true));
  assertNoBannedStrings("offDayBlocks(sample)", offDayBlocks("2026-12-28", true));
  assertNoBannedStrings("defaultProfileData()", sample);

  assertNoBannedStrings("renderToday(sample)", renderToday(sample, { todayMode: "track" }));
  assertNoBannedStrings("renderToday(sample edit)", renderToday(sample, { todayMode: "edit" }));
  assertNoBannedStrings("renderFreelance(sample fitness)", renderFreelance(sample, { hustleView: "fitness" }));
  assertNoBannedStrings("renderFreelance(sample hustle)", renderFreelance(sample, { hustleView: "hustle" }));
  assertNoBannedStrings("renderMiles(sample)", renderMiles(sample, {}));
  assertNoBannedStrings("renderProof(sample)", renderProof(sample, {}));
  assertNoBannedStrings("renderProfile(sample)", renderProfile(sample, {}, [{ id: "p1", preset: "marco", displayName: "Sample profile", active: true }]));
});

test("scrubLegacySampleProfile migrates old sample data and never touches blank profiles", () => {
  const legacySample = {
    preset: "marco",
    settings: {
      displayName: "Marco",
      bio: "Product builder who turns messy operations into clear tools.",
      portfolioUrl: "https://marco-serrano.netlify.app/",
      linkedinUrl: "https://linkedin.com/in/marco-serrano25",
      hustlePlaybook: { niche: "Orlando local businesses", positioning: "Tesla demo" },
    },
    schedule: { 0: [{ id: "s-brunch", label: "Brunch + downtime with girlfriend" }] },
    day30Questions: ["What did Uber actually net?"],
    workOverrides: { "2026-08-10": { type: "off", note: "Off - workout with coworker still on" } },
  };
  const scrubbed = scrubLegacySampleProfile(legacySample);
  assert.equal(scrubbed.settings.displayName, "Sample profile");
  assert.equal(scrubbed.settings.portfolioUrl, "");
  assert.equal(scrubbed.settings.linkedinUrl, "");
  assert.equal(scrubbed.settings.hustlePlaybook, null);
  assertNoBannedStrings("scrubbed legacy sample", scrubbed);

  const blankUser = {
    preset: "blank",
    settings: {
      displayName: "Marco",
      bio: "My own messy operations note",
      portfolioUrl: "https://marco-serrano.netlify.app/",
    },
    schedule: { 0: [{ id: "u1", label: "Brunch with girlfriend" }] },
    day30Questions: ["Family call happened?"],
    workOverrides: { "2026-08-10": { type: "off", note: "Workout with coworker" } },
  };
  const untouched = scrubLegacySampleProfile(blankUser);
  assert.deepEqual(untouched, blankUser);
});

test("visible Sample label appears on every sample surface and not on blank surfaces", () => {
  const sample = makeSampleState();
  const blank = makeBlankState();

  assert.match(renderToday(sample, { todayMode: "track" }), /Sample/);
  assert.match(renderToday(sample, { todayMode: "edit" }), /Sample/);
  assert.match(renderFreelance(sample, { hustleView: "fitness" }), /<p class="eyebrow">Sample<\/p>\s*<h1 class="display">Fitness<\/h1>/);
  assert.match(renderFreelance(sample, { hustleView: "hustle" }), /<p class="eyebrow">Sample<\/p>\s*<h1 class="display">Hustle<\/h1>/);
  assert.match(renderMiles(sample, {}), /Sample/);
  assert.match(renderProof(sample, {}), /Sample/);
  assert.match(renderProfile(sample, {}, []), /<p class="eyebrow">You<\/p>/); // one Sample label per screen: name carries it

  assert.doesNotMatch(renderToday(blank, { todayMode: "track" }), /\bSample\b/);
  assert.doesNotMatch(renderToday(blank, { todayMode: "edit" }), /\bSample\b/);
  assert.doesNotMatch(renderFreelance(blank, { hustleView: "fitness" }), /\bSample\b/);
  assert.doesNotMatch(renderFreelance(blank, { hustleView: "hustle" }), /\bSample\b/);
  assert.doesNotMatch(renderMiles(blank, {}), /\bSample\b/);
  assert.doesNotMatch(renderProof(blank, {}), /\bSample\b/);
  assert.doesNotMatch(renderProfile(blank, {}, []), /\bSample\b/);
});

test("Money/Miles naming, Profile app-mode copy, aria-pressed, and Miles stray $ glyph", () => {
  const sample = makeSampleState();
  const blank = makeBlankState({ settings: { ...makeBlankState().settings, appMode: "simple" } });
  const blankFull = makeBlankState({ settings: { ...makeBlankState().settings, appMode: "full" } });

  assert.equal(profileAppModeCopy(sample), "Simple has 4 tabs (Today, Train, Proof, Profile). Full adds Miles (5 tabs).");
  assert.equal(profileAppModeCopy(blank), "Simple has 4 tabs (Today, Train, Proof, Profile). Full adds Money (5 tabs).");

  const sampleProfileHtml = renderProfile(sample, {}, []);
  assert.match(sampleProfileHtml, /Full adds Miles \(5 tabs\)/);
  assert.match(sampleProfileHtml, /data-action="set-app-mode" data-mode="simple" aria-pressed="false"/);
  assert.match(sampleProfileHtml, /data-action="set-app-mode" data-mode="full" aria-pressed="true"/);

  const blankProfileHtml = renderProfile(blank, {}, []);
  assert.match(blankProfileHtml, /Full adds Money \(5 tabs\)/);
  assert.match(blankProfileHtml, /data-action="set-app-mode" data-mode="simple" aria-pressed="true"/);
  assert.match(blankProfileHtml, /data-action="set-app-mode" data-mode="full" aria-pressed="false"/);

  const sampleMilesHtml = renderMiles(sample, {});
  const blankMoneyHtml = renderMiles(blankFull, {});
  assert.match(sampleMilesHtml, new RegExp(`<h1 class="display">${tabLabelFor("miles", sample)}</h1>`));
  assert.match(blankMoneyHtml, new RegExp(`<h1 class="display">${tabLabelFor("miles", blankFull)}</h1>`));
  assert.doesNotMatch(sampleMilesHtml, /<p class="help-text">\$<\/p>/);
  assert.doesNotMatch(blankMoneyHtml, /<p class="help-text">\$<\/p>/);
  assert.match(sampleMilesHtml, /<p class="help-text">earnings<\/p>/);
  assert.match(blankMoneyHtml, /<p class="help-text">earnings<\/p>/);
});

test("Today edit view keeps Today H1 with Edit the track eyebrow", () => {
  const html = renderToday(makeBlankState(), { todayMode: "edit" });
  assert.match(html, /<h1 class="display">Today<\/h1>/);
  assert.match(html, /<p class="eyebrow">Edit the track<\/p>/);
});

test("Today shows at most one nudge card at a time (backup first, then install)", () => {
  const bothEligible = makeBlankState({
    settings: {
      ...makeBlankState().settings,
      lastBackupAt: null,
      backupNudgeDismissed: false,
      installTipDismissed: false,
    },
  });
  const firstHtml = renderToday(bothEligible, { todayMode: "track" }, { canInstall: true, standalone: false });
  assert.equal((firstHtml.match(/data-region="today-nudge"/g) || []).length, 1);
  assert.equal((firstHtml.match(/>Not now</g) || []).length, 1);
  assert.match(firstHtml, /Export JSON/);
  assert.doesNotMatch(firstHtml, /data-action="install-pwa"/);

  const backupDismissed = makeBlankState({
    settings: {
      ...makeBlankState().settings,
      lastBackupAt: null,
      backupNudgeDismissed: true,
      installTipDismissed: false,
    },
  });
  const secondHtml = renderToday(backupDismissed, { todayMode: "track" }, { canInstall: true, standalone: false });
  assert.equal((secondHtml.match(/data-region="today-nudge"/g) || []).length, 1);
  assert.equal((secondHtml.match(/>Don't remind me</g) || []).length, 1);
  assert.match(secondHtml, /data-action="install-pwa"/);
  assert.doesNotMatch(secondHtml, /Export JSON/);
});

test("WorkoutBuilderModal shows singular/plural muscle group save label, expected count, and Change gear", () => {
  const bwState = makeBlankState({
    fitnessSettings: {
      equipmentAvailable: ["bodyweight"],
      experienceLevel: "beginner",
      splitType: "ppl",
      sessionMinutes: 60,
    },
  });

  const noneHtml = renderWorkoutBuilderModal({ selectedMuscleGroups: [] }, bwState);
  assert.match(noneHtml, />\s*Save\s*<\/button>/);
  assert.match(noneHtml, /data-action="workout-builder-change-gear"/);
  assert.match(noneHtml, /Bodyweight only/);

  const oneHtml = renderWorkoutBuilderModal({ selectedMuscleGroups: ["chest"] }, bwState);
  assert.match(oneHtml, /Save · 1 muscle group/);
  assert.doesNotMatch(oneHtml, /Save · 1 muscle groups/);
  assert.match(oneHtml, /Builds 4-5 exercises across your selected group\./);

  const fourHtml = renderWorkoutBuilderModal(
    { selectedMuscleGroups: ["chest", "shoulders", "triceps", "abs"] },
    bwState
  );
  assert.match(fourHtml, /Save · 4 muscle groups/);
  assert.match(fourHtml, /Builds 4-5 exercises across your selected groups\./);
  assert.doesNotMatch(fourHtml, /already locked in/i);
});

test("createUndoTimer uses >=15s window and pauses independently on hover and focus", () => {
  assert.ok(UNDO_TOAST_MS >= 15000, `expected UNDO_TOAST_MS >= 15000, got ${UNDO_TOAST_MS}`);

  let now = 0;
  let nextId = 1;
  const timers = new Map();
  const fakeTimer = createUndoTimer({
    nowFn: () => now,
    setTimeoutFn: (fn, ms) => {
      const id = nextId++;
      timers.set(id, {
        fn: () => {
          timers.delete(id);
          fn();
        },
        at: now + ms,
      });
      return id;
    },
    clearTimeoutFn: (id) => {
      timers.delete(id);
    },
  });

  let expired = 0;
  fakeTimer.start(UNDO_TOAST_MS, () => {
    expired += 1;
  });
  assert.equal(fakeTimer.isActive(), true);
  assert.equal(timers.size, 1);

  now = 4000;
  fakeTimer.pause("hover");
  assert.equal(fakeTimer.isPaused(), true);
  assert.equal(timers.size, 0);
  assert.equal(fakeTimer.getRemainingMs(), UNDO_TOAST_MS - 4000);
  assert.ok(fakeTimer.getRemainingMs() >= 10000);

  // Focus enters while hovered, then mouse leaves — timer must stay paused.
  fakeTimer.pause("focus");
  fakeTimer.resume("hover");
  assert.equal(fakeTimer.isPaused(), true);
  assert.equal(timers.size, 0);

  // Focus leaves — timer resumes with full remaining time.
  now = 9000;
  fakeTimer.resume("focus");
  assert.equal(fakeTimer.isPaused(), false);
  assert.equal(timers.size, 1);
  const [entry] = timers.values();
  assert.equal(entry.at, 9000 + (UNDO_TOAST_MS - 4000));

  // Second pause/resume cycle preserves exact remaining window.
  now = 12000;
  fakeTimer.pause("hover");
  assert.equal(fakeTimer.getRemainingMs(), UNDO_TOAST_MS - 7000);
  now = 18000;
  fakeTimer.resume("hover");
  const [entry2] = timers.values();
  assert.equal(entry2.at, 18000 + (UNDO_TOAST_MS - 7000));

  // Firing callback expires cleanly.
  entry2.fn();
  assert.equal(expired, 1);
  assert.equal(fakeTimer.isActive(), false);

  // Clear cancels pending timer.
  fakeTimer.start(UNDO_TOAST_MS, () => {
    expired += 1;
  });
  assert.equal(timers.size, 1);
  fakeTimer.clear();
  assert.equal(timers.size, 0);
  assert.equal(fakeTimer.isActive(), false);

  // Pausing when inactive is a no-op.
  fakeTimer.pause("hover");
  assert.equal(fakeTimer.isPaused(), false);
});

test("createToastController protects active undo from plain showToast and queues/clears properly", () => {
  let now = 0;
  let nextId = 1;
  let currentToast = null;
  const timers = new Map();
  const fireNextAt = () => {
    const entries = [...timers.entries()].sort((a, b) => a[1].at - b[1].at);
    if (!entries.length) return false;
    const [id, item] = entries[0];
    timers.delete(id);
    now = item.at;
    item.fn();
    return true;
  };

  const ctrl = createToastController({
    setToast: (t) => {
      currentToast = t;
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

  // 1) Plain toast while undo is active does NOT cancel/replace undo.
  let expiredCount = 0;
  ctrl.offerUndo({
    message: "Exercise removed",
    action: "fitness-undo",
    actionLabel: "Undo",
    onExpire: () => {
      expiredCount += 1;
    },
  });
  assert.equal(currentToast?.action, "fitness-undo");
  assert.equal(ctrl.isUndoActive(), true);

  now = 2000;
  const shownImmediately = ctrl.showToast("Equipment updated");
  assert.equal(shownImmediately, false);
  assert.equal(currentToast?.message, "Exercise removed");
  assert.equal(currentToast?.action, "fitness-undo");
  assert.equal(ctrl.getQueuedMessage(), "Equipment updated");
  assert.ok(ctrl.getRemainingMs() === UNDO_TOAST_MS - 2000);

  // Hover pause keeps undo alive past original deadline.
  now = 5000;
  ctrl.pause("hover");
  now = 20000;
  assert.equal(ctrl.isUndoActive(), true);
  assert.equal(currentToast?.action, "fitness-undo");
  ctrl.resume("hover");

  // Natural expiry invokes onExpire and then shows queued plain toast for PLAIN_TOAST_MS.
  assert.equal(fireNextAt(), true);
  assert.equal(expiredCount, 1);
  assert.equal(now, 20000 + (UNDO_TOAST_MS - 5000));
  assert.equal(ctrl.isUndoActive(), false);
  assert.equal(currentToast?.message, "Equipment updated");
  assert.equal(currentToast?.action, undefined);

  // Plain toast clears after PLAIN_TOAST_MS.
  assert.equal(fireNextAt(), true);
  assert.equal(now, 20000 + (UNDO_TOAST_MS - 5000) + PLAIN_TOAST_MS);
  assert.equal(currentToast, null);

  // 2) Clicking Undo discards any queued plain toast and shows "Undone" confirmation.
  ctrl.offerUndo({ message: "Workout removed", action: "app-undo", actionLabel: "Undo" });
  ctrl.showToast("Incidental toast");
  ctrl.completeUndo("Undone");
  assert.equal(ctrl.isUndoActive(), false);
  assert.equal(ctrl.getQueuedMessage(), null);
  assert.equal(currentToast?.message, "Undone");
  assert.equal(currentToast?.action, undefined);
  assert.equal(fireNextAt(), true);
  assert.equal(currentToast, null);

  // 3) New offerUndo resets to a fresh full window.
  now = 1000;
  ctrl.offerUndo({ message: "First", action: "app-undo" });
  now = 11000;
  ctrl.offerUndo({ message: "Second", action: "fitness-undo" });
  assert.equal(currentToast?.message, "Second");
  assert.equal(ctrl.getRemainingMs(), UNDO_TOAST_MS);
});
