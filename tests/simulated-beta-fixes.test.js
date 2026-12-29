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
const beta = await import("../src/beta.js");
const theme = await import("../src/theme.js");
const { findNextCoreBlock, isLateRetroactiveCheck, RETROACTIVE_THRESHOLD_MINUTES } = await import("../src/work.js");
const { renderToday } = await import("../src/ui/Today.js");
const { renderWelcomeModal } = await import("../src/ui/Welcome.js");
const { renderWorkoutBuilderModal } = await import("../src/ui/fitness/WorkoutBuilderModal.js");
const { renderFitness } = await import("../src/ui/Fitness.js");
const { renderProfile, renderResetConfirmModal } = await import("../src/ui/Profile.js");
const { renderFreelance, renderOutreachEditorModal } = await import("../src/ui/Freelance.js");
const { renderHustleEditorModal } = await import("../src/ui/HustleEditor.js");
const { generateWorkoutPlan } = await import("../src/fitness-plan.js");
const {
  PPL_PRESETS,
  UL_PRESETS,
  CALISTHENICS_PRESETS,
  exerciseAllowedForLevel,
  normalizeExperienceLevel,
  restPresetsForSettings,
  sessionRestSummary,
} = await import("../src/fitness.js");
const { BLOCK_PRESETS } = await import("../src/setup-presets.js");
const { streakAtRisk } = await import("../src/streaks.js");
const { isBackupNagEligible, formatBackupDate, backupFilename } = await import("../src/backup.js");
const { todayKey, dateKey, addDays, parseDateKey, formatDisplayDate } = await import("../src/dates.js");
const { hustleModeConfig } = await import("../src/hustle-packs.js");

const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const mainJs = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

function shift(base, delta) {
  return dateKey(addDays(parseDateKey(base), delta));
}

function makeDayState({ completions = {}, blocks = null, startDate = null, preset = "blank", createdAt = null, lastBackupAt = null } = {}) {
  const dayBlocks = blocks || [
    { id: "morning", label: "Morning routine", time: "7:00 - 8:00 AM", soft: false },
    { id: "deep", label: "Deep work", time: "10:00 AM - 12:00 PM", soft: false },
    { id: "evening", label: "Evening review", time: "6:00 - 7:00 PM", soft: false },
    { id: "wind", label: "Wind down", time: "9:00 PM", soft: true },
  ];
  const schedule = {};
  for (let d = 0; d < 7; d++) schedule[String(d)] = dayBlocks;
  return {
    preset,
    createdAt,
    challenge: startDate ? { startDate, lengthDays: 30, status: "active" } : null,
    schedule,
    dateSchedules: {},
    workOverrides: {},
    completions,
    celebrations: {},
    uberLog: [],
    outreachLog: [],
    events: [],
    hustleChecks: {},
    day30Answers: {},
    day30Questions: ["Q1?"],
    scheduleEdits: [],
    fitnessLog: [],
    fitnessSettings: {
      preferredUnit: "lb",
      equipmentAvailable: ["bodyweight"],
      experienceLevel: "beginner",
      goal: "build_muscle",
      splitType: "ppl",
      sessionMinutes: 60,
      restSeconds: 90,
      prefsCaptured: true,
    },
    settings: {
      displayName: preset === "marco" ? "Sample profile" : "Tester",
      bio: "",
      appMode: "simple",
      theme: "dark",
      lastBackupAt,
      backupNudgeDismissed: false,
      installTipDismissed: true,
      yesterdayCatchUp: true,
      hustlePlaybook: null,
    },
  };
}

test("Defect 1: arbitrary ?guest=<id> truly isolates storage and theme keys and preserves main data", () => {
  memStorage.clear();

  assert.equal(beta.sanitizeGuestId("beta-01"), "beta-01");
  assert.equal(beta.sanitizeGuestId("Alice"), "alice");
  assert.equal(beta.sanitizeGuestId("student_2"), "student_2");
  assert.equal(beta.sanitizeGuestId("../bad"), null);
  assert.equal(beta.sanitizeGuestId(""), null);
  assert.equal(beta.storeKeyForGuest("alice"), "marco-tracker-v4:guest:alice");
  assert.equal(beta.themeKeyForGuest("alice"), "marco-theme:guest:alice");
  assert.equal(beta.storeKeyForGuest(null), "marco-tracker-v4");
  assert.equal(beta.themeKeyForGuest(null), "marco-theme");

  // Seed main non-guest store + legacy key
  memStorage.set("marco-tracker-v1", JSON.stringify({ completions: {}, uberLog: [] }));
  store.loadState({ search: "" });
  assert.equal(store.getCurrentStoreKey(), "marco-tracker-v4");
  store.updateSettings({ displayName: "MainUser" });
  store.finishOnboarding({ displayName: "MainUser", focus: "both", equipmentAvailable: ["bodyweight"] });
  const mainSnapshotBefore = memStorage.get("marco-tracker-v4");

  // Load guest alice
  store.loadState({ search: "?guest=alice" });
  assert.equal(store.getCurrentGuestId(), "alice");
  assert.equal(store.getCurrentStoreKey(), "marco-tracker-v4:guest:alice");
  assert.equal(store.state.settings.displayName, "");
  store.finishOnboarding({ displayName: "Alice", focus: "schedule", equipmentAvailable: ["bodyweight"] });
  assert.equal(store.state.settings.displayName, "Alice");

  // Load guest bob — must NOT see Alice or Main
  store.loadState({ search: "?guest=bob" });
  assert.equal(store.getCurrentGuestId(), "bob");
  assert.equal(store.getCurrentStoreKey(), "marco-tracker-v4:guest:bob");
  assert.equal(store.state.settings.displayName, "");
  store.finishOnboarding({ displayName: "Bob", focus: "fitness", equipmentAvailable: ["bodyweight"] });

  // Return to alice — restores Alice's state
  store.loadState({ search: "?guest=alice" });
  assert.equal(store.state.settings.displayName, "Alice");

  // Resetting alice does NOT touch main, legacy v1, or bob
  store.restartFromOnboarding();
  assert.ok(memStorage.get("marco-tracker-v1"));
  assert.equal(memStorage.get("marco-tracker-v4"), mainSnapshotBefore);
  store.loadState({ search: "?guest=bob" });
  assert.equal(store.state.settings.displayName, "Bob");

  // Returning to no-guest loads main profile untouched
  store.loadState({ search: "" });
  assert.equal(store.state.settings.displayName, "MainUser");

  // Theme helper scopes per guest id
  memStorage.set("marco-theme", "light");
  memStorage.set("marco-theme:guest:alice", "high");
  assert.equal(theme.getStoredTheme(null), "light");
  assert.equal(theme.getStoredTheme("alice"), "high");
  assert.equal(theme.getStoredTheme("bob"), "dark");

  // index.html early theme bootstrap supports arbitrary safe guest ids
  assert.match(indexHtml, /\[a-z0-9\]\[a-z0-9_-\]\{0,31\}/);
});

test("Defect 2: Next never points to missed past blocks and checking current keeps missed visible", () => {
  const today = todayKey();
  const blocks = [
    { id: "m1", label: "Morning routine", time: "7:00 - 8:00 AM", soft: false },
    { id: "d1", label: "Deep work", time: "1:00 - 3:00 PM", soft: false },
    { id: "e1", label: "Evening reset", time: "6:00 - 7:00 PM", soft: false },
    { id: "w1", label: "Wind down", time: "9:00 PM", soft: true },
  ];

  // At 2:00 PM (840), Morning routine is missed, Deep work is current, Evening reset is upcoming.
  const midDay = findNextCoreBlock(blocks, {}, 840);
  assert.equal(midDay.focus?.id, "d1");
  assert.equal(midDay.mode, "now");
  assert.deepEqual(midDay.missedIds, ["m1"]);

  // Checking the current block (Deep work) must NOT hide missed Morning routine.
  const afterCurrent = findNextCoreBlock(blocks, { d1: true }, 840);
  assert.equal(afterCurrent.focus?.id, "e1");
  assert.equal(afterCurrent.mode, "next");
  assert.deepEqual(afterCurrent.missedIds, ["m1"]);

  const state = makeDayState({ blocks, completions: { [today]: { d1: true } }, startDate: shift(today, -4) });
  const midHtml = renderToday(state, { tab: "today", todayMode: "track", selectedDate: today }, { nowMins: 840 });
  assert.match(midHtml, /chip-missed">Missed<\/span>/);
  assert.match(midHtml, /1 missed earlier/);

  // At 10:00 PM (1320) with m1 and e1 still unchecked, mode MUST be catchup (never next).
  const late = findNextCoreBlock(blocks, { d1: true }, 1320);
  assert.equal(late.mode, "catchup");
  assert.equal(late.focus?.id, "m1");
  assert.deepEqual(late.missedIds, ["m1", "e1"]);

  const lateHtml = renderToday(state, { tab: "today", todayMode: "track", selectedDate: today }, { nowMins: 1320 });
  assert.match(lateHtml, /Catch-up \(missed\): Morning routine/);
  assert.doesNotMatch(lateHtml, /Next: Morning routine/);
  assert.match(lateHtml, />Catch up<\/button>/);
});

test("Defect 3: training level asked, advanced bodyweight gated from Beginner, Week 0 fixed, rest copy consistent", () => {
  assert.equal(normalizeExperienceLevel("expert"), "advanced");
  assert.equal(normalizeExperienceLevel("advanced"), "advanced");
  assert.equal(normalizeExperienceLevel("intermediate"), "intermediate");
  assert.equal(normalizeExperienceLevel("beginner"), "beginner");

  const baseState = store.defaultProfileData();
  const step3Html = renderWelcomeModal(
    { welcomeStep: 3, welcomeFocus: "both", welcomeEquipment: ["bodyweight"], welcomeFitnessLevel: "beginner" },
    baseState
  );
  assert.match(step3Html, /Training level/);
  assert.match(step3Html, /Beginner/);
  assert.match(step3Html, /Intermediate/);
  assert.match(step3Html, /Advanced/);

  const builderHtml = renderWorkoutBuilderModal({ selectedMuscleGroups: ["quads"] }, makeDayState());
  assert.match(builderHtml, /aria-label="Training level"/);
  assert.match(builderHtml, /Beginner/);
  assert.match(builderHtml, /Intermediate/);
  assert.match(builderHtml, /Advanced/);

  // finishOnboarding persists experienceLevel
  memStorage.clear();
  store.loadState({ search: "" });
  store.finishOnboarding({
    displayName: "",
    focus: "fitness",
    equipmentAvailable: ["bodyweight"],
    experienceLevel: "intermediate",
  });
  assert.equal(store.state.fitnessSettings.experienceLevel, "intermediate");

  // Beginner bodyweight-only gating excludes advanced/intermediate skill & plyo moves across all splits
  const forbiddenForBeginner = [
    "Pistol Squat Progression",
    "Shrimp Squat",
    "Jump Squat",
    "Skater Hop",
    "Wall Handstand Push-Up",
    "Handstand Hold",
    "Archer Push-Up",
    "Burpee",
  ];
  for (const name of forbiddenForBeginner) {
    assert.equal(exerciseAllowedForLevel({ name }, "beginner"), false, `${name} should be blocked for beginner`);
    assert.equal(exerciseAllowedForLevel({ name }, "advanced"), true, `${name} should be allowed for advanced`);
  }

  for (const [splitType, groups] of [
    ["ppl", PPL_PRESETS.push],
    ["ppl", PPL_PRESETS.pull],
    ["ppl", PPL_PRESETS.legs],
    ["ul", UL_PRESETS.upper],
    ["ul", UL_PRESETS.lower],
    ["calisthenics", CALISTHENICS_PRESETS.full_body],
  ]) {
    const plan = generateWorkoutPlan({
      selectedGroups: groups,
      equipment: ["bodyweight"],
      experienceLevel: "beginner",
      splitType,
      sessionMinutes: 60,
    });
    assert.ok(plan.length > 0, `expected beginner plan for ${splitType}`);
    for (const ex of plan) {
      assert.equal(
        forbiddenForBeginner.includes(ex.name),
        false,
        `beginner ${splitType} plan must not contain ${ex.name}`
      );
    }
  }

  // Week 0 vs Week 1 fix + consistent rest copy/presets
  const session = {
    id: "ws-1",
    date: todayKey(),
    startedAt: new Date().toISOString(),
    completedAt: null,
    exercises: [
      { id: "e1", name: "Push-Up", muscleGroup: "chest", restSeconds: 120, sets: [{ id: "s1", reps: 10, weight: 0, done: false }] },
      { id: "e2", name: "Plank", muscleGroup: "abs", restSeconds: 75, sets: [{ id: "s2", duration: 30, weight: 0, done: false }] },
    ],
  };
  const fitState = makeDayState();
  fitState.fitnessLog = [session];
  fitState.fitnessSettings.focusExercise = { name: "Push-Up", startedAt: todayKey(), weekIndex: 1 };
  const fitHtml = renderFitness(fitState, { fitnessTab: "today", fitnessRestPresetsOpen: true });
  assert.doesNotMatch(fitHtml, /Week 0/);
  assert.match(fitHtml, /0 this week/);
  assert.match(fitHtml, /Focus · Week 1/);

  const summary = sessionRestSummary(session, fitState.fitnessSettings);
  assert.equal(summary.copyLabel, "75-120s per move · 90s default");
  assert.ok(restPresetsForSettings(fitState.fitnessSettings).includes(90));
  assert.match(fitHtml, /75-120s per move · 90s default/);
  assert.match(fitHtml, /Rest 90s/);
});

test("Defect 4: onboarding explains Build vs Maintain, offers student/class blocks, no choice checkmarks, Day 1 never says streak at risk", () => {
  const baseState = store.defaultProfileData();
  const step1Html = renderWelcomeModal({ welcomeStep: 1, welcomeFocus: "both" }, baseState);
  assert.doesNotMatch(step1Html, /choice-tile-check/);

  const step2Html = renderWelcomeModal(
    { welcomeStep: 2, setupBuildDays: [0, 1, 2], setupBlockPreset: "student" },
    baseState
  );
  assert.match(step2Html, /Build days = heavier push/i);
  assert.match(step2Html, /Other days = Maintain/i);
  assert.match(step2Html, /Classes \+ study/);
  assert.doesNotMatch(step2Html, /choice-tile-check/);

  const step3Html = renderWelcomeModal(
    { welcomeStep: 3, welcomeEquipment: ["bodyweight"] },
    baseState
  );
  assert.doesNotMatch(step3Html, /equipment-preset-btn[^>]*><svg/);

  const studentLabels = BLOCK_PRESETS.student.map((b) => b.label).join(" ");
  assert.match(studentLabels, /Classes/i);
  assert.match(studentLabels, /Study session/i);
  assert.match(studentLabels, /Assignments/i);

  const day1State = makeDayState({ startDate: todayKey(), completions: {} });
  assert.equal(streakAtRisk(day1State, todayKey()), false);
  const lateDay1Html = renderToday(day1State, { tab: "today", todayMode: "track", selectedDate: todayKey() }, { nowMins: 21 * 60 });
  assert.doesNotMatch(lateDay1Html, /Streak at risk/i);
});

test("Defect 5: export nag suppressed on sample and fresh profiles, and dates use local calendar", () => {
  const today = todayKey();
  const sample = makeDayState({ preset: "marco", startDate: shift(today, -12), lastBackupAt: null });
  const freshDay1 = makeDayState({ preset: "blank", startDate: today, lastBackupAt: null });
  const freshNoChallenge = makeDayState({ preset: "blank", startDate: null, createdAt: new Date().toISOString(), lastBackupAt: null });
  const returning = makeDayState({ preset: "blank", startDate: shift(today, -5), lastBackupAt: null });

  assert.equal(isBackupNagEligible(sample), false);
  assert.equal(isBackupNagEligible(freshDay1), false);
  assert.equal(isBackupNagEligible(freshNoChallenge), false);
  assert.equal(isBackupNagEligible(returning), true);

  assert.doesNotMatch(renderToday(sample, { tab: "today", todayMode: "track" }), /No fresh export/);
  assert.doesNotMatch(renderToday(freshDay1, { tab: "today", todayMode: "track" }), /No fresh export/);
  assert.match(renderToday(returning, { tab: "today", todayMode: "track" }), /No fresh export/);

  assert.doesNotMatch(renderProfile(sample, {}, []), /No fresh export/);
  assert.doesNotMatch(renderProfile(freshDay1, {}, []), /No fresh export/);
  assert.match(renderProfile(returning, {}, []), /No fresh export/);
  assert.doesNotMatch(renderResetConfirmModal(sample), /No recent export/);

  // Local calendar formatting matches dateKey(new Date(ts)) rather than UTC slice
  const lateLocal = new Date(2026, 11, 28, 23, 30, 0);
  const expectedLocalDisplay = formatDisplayDate(dateKey(lateLocal));
  assert.equal(formatBackupDate(lateLocal.toISOString()), expectedLocalDisplay);
  assert.equal(backupFilename(lateLocal), `locked-in-backup-${dateKey(lateLocal)}.json`);
});

test("Defect 6: retroactive late check requires attestation while on-time check stays fast", () => {
  const today = todayKey();
  const blocks = [
    { id: "m1", label: "Morning routine", time: "7:00 - 8:00 AM", soft: false },
    { id: "n1", label: "Night study", time: "8:00 - 9:00 PM", soft: false },
    { id: "s1", label: "Wind down", time: "7:00 - 8:00 AM", soft: true },
    { id: "u1", label: "Anytime core", time: "", soft: false },
  ];

  // Morning block (ended 8:00 AM = 480) checked at 9:00 PM (1260) -> late!
  const late = isLateRetroactiveCheck(blocks[0], { date: today, today, nowMins: 1260, blocks });
  assert.equal(late.late, true);
  assert.ok(late.minutesLate >= RETROACTIVE_THRESHOLD_MINUTES);

  // Just after block ends (9:00 AM = 540) -> fast path
  const onTime = isLateRetroactiveCheck(blocks[0], { date: today, today, nowMins: 540, blocks });
  assert.equal(onTime.late, false);

  // Soft block & untimed block -> fast path
  assert.equal(isLateRetroactiveCheck(blocks[2], { date: today, today, nowMins: 1260, blocks }).late, false);
  assert.equal(isLateRetroactiveCheck(blocks[3], { date: today, today, nowMins: 1260, blocks }).late, false);

  // main.js wires attestation confirm modal before committing late checks
  assert.match(mainJs, /isLateRetroactiveCheck\(/);
  assert.match(mainJs, /Confirm late check\?/);
  assert.match(mainJs, /Yes, I finished it/);
  assert.match(mainJs, /Leave missed/);
});

test("Defect 7: Hustle mode toggle switches between honest Outreach and Creator pipeline labels", () => {
  const blankOutreach = makeDayState();
  const outreachHtml = renderFreelance(blankOutreach, { hustleView: "hustle" });
  assert.match(outreachHtml, /data-action="set-hustle-mode" data-mode="outreach"/);
  assert.match(outreachHtml, /data-action="set-hustle-mode" data-mode="creator"/);
  assert.match(outreachHtml, /local-service and freelance client outreach/i);
  assert.match(outreachHtml, /Load outreach starter/);

  const creatorBlank = makeDayState();
  creatorBlank.settings.hustleMode = "creator";
  const creatorEmptyHtml = renderFreelance(creatorBlank, { hustleView: "hustle" });
  assert.match(creatorEmptyHtml, /Creator pipeline/);
  assert.match(creatorEmptyHtml, /Set your creator lane to start/);
  assert.match(creatorEmptyHtml, /Load creator starter/);

  const creatorActive = makeDayState();
  creatorActive.settings.hustleMode = "creator";
  creatorActive.settings.hustlePlaybook = {
    niche: "Short-form video essays",
    positioning: "One video per week",
    moneyBlock: "Mon/Wed edit block",
    weeklyFlow: [{ id: "f1", label: "Draft script", detail: "Hook first" }],
    ramp: [{ id: "r1", label: "Week 1", items: ["Publish 1"] }],
    scripts: { warmDm: "Collab?", contraHeadline: "", socialPost: "", discoveryOpener: "" },
  };
  creatorActive.outreachLog = [
    { id: "c1", date: todayKey(), who: "Episode 1", channel: "YouTube", status: "published", note: "" },
  ];
  const creatorLogHtml = renderFreelance(creatorActive, { hustleView: "hustle", hustleTab: "log" });
  assert.match(creatorLogHtml, /Content pipeline/);
  assert.match(creatorLogHtml, /published/);
  assert.match(creatorLogHtml, /in progress\+/);
  for (const stage of hustleModeConfig("creator").statuses) {
    assert.match(creatorLogHtml, new RegExp(`data-status="${stage}"`));
  }

  const creatorModalHtml = renderOutreachEditorModal({}, creatorActive);
  assert.match(creatorModalHtml, /Title \/ topic/);
  assert.match(creatorModalHtml, /Platform/);
  assert.match(creatorModalHtml, /Stage/);

  const creatorEditorHtml = renderHustleEditorModal(creatorActive, { hustleEditorTab: "scripts" });
  assert.match(creatorEditorHtml, /Collab pitch/);
  assert.match(creatorEditorHtml, /Channel hook/);
});

test("Defect 8: disabled Remove sole profile shows accessible reason text", () => {
  const s = makeDayState();
  const singleHtml = renderProfile(s, {}, [{ id: "p1", preset: "blank", displayName: "Only", active: true }]);
  assert.match(singleHtml, /data-action="delete-profile"[^>]*disabled[^>]*aria-describedby="sole-profile-delete-reason"/);
  assert.match(singleHtml, /id="sole-profile-delete-reason"[^>]*>At least one profile is required\./);

  const multiHtml = renderProfile(s, {}, [
    { id: "p1", preset: "blank", displayName: "One", active: true },
    { id: "p2", preset: "blank", displayName: "Two", active: false },
  ]);
  assert.doesNotMatch(multiHtml, /id="sole-profile-delete-reason"/);
  assert.doesNotMatch(multiHtml, /aria-describedby="sole-profile-delete-reason"/);
});
