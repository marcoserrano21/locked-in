import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import { fileURLToPath } from "node:url";

const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => { memStorage.set(k, String(v)); },
  removeItem: (k) => { memStorage.delete(k); },
  clear: () => { memStorage.clear(); },
};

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
          export function renderInteractiveBodyMap(selected = [], side = "front") {
            return \`<svg data-mock-interactive-map data-side="\${side}" data-selected="\${selected.join(",")}"></svg>\`;
          }
        `,
      };
    }
    return nextLoad(url, context);
  },
});

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const styleCss = read("src/style.css");
const directionsCss = read("src/directions/directions.css");
const daylightCss = read("src/directions/daylight.css");
const mainJs = read("src/main.js");

const {
  MAIN_MUSCLE_GROUPS,
  MUSCLE_PRESETS,
  isMusclePresetActive,
  toggleMusclePresetSelection,
  PPL_PRESETS,
  UL_PRESETS,
  CALISTHENICS_PRESETS,
  HIIT_PRESETS,
} = await import("../src/fitness.js");
const { renderCommitModal } = await import("../src/ui/Commit.js");
const { renderCelebrate } = await import("../src/ui/Celebrate.js");
const dirA = await import("../src/directions/a.js");
const dirB = await import("../src/directions/b.js");
const dirC = await import("../src/directions/c.js");
const { renderWorkoutCompletion } = await import("../src/ui/fitness/WorkoutCompletion.js");
const { renderTipsModal } = await import("../src/ui/Tips.js");
const { renderWelcomeModal } = await import("../src/ui/Welcome.js");
const { renderPrivacyModal } = await import("../src/ui/Privacy.js");
const { renderConfirmModal } = await import("../src/ui/Install.js");
const { renderEditConfirmModal, renderBlockEditorModal } = await import("../src/ui/Plan.js");
const { renderShiftSheet } = await import("../src/ui/plan/ShiftSheet.js");
const {
  renderProfileEditorModal,
  renderDeleteProfileModal,
  renderImportPreviewModal,
  renderResetConfirmModal,
  renderRestartOnboardingModal,
} = await import("../src/ui/Profile.js");
const { renderUberEditorModal } = await import("../src/ui/Miles.js");
const { renderOutreachEditorModal } = await import("../src/ui/Freelance.js");
const { renderHustleEditorModal } = await import("../src/ui/HustleEditor.js");
const { renderAddExerciseModal, renderWorkoutDetailModal } = await import("../src/ui/Fitness.js");
const { renderFitnessPrefsModal } = await import("../src/ui/fitness/FitnessPrefsModal.js");
const { renderWorkoutBuilderModal } = await import("../src/ui/fitness/WorkoutBuilderModal.js");
const { renderExerciseMenu } = await import("../src/ui/fitness/ExerciseMenu.js");
const { renderDateField } = await import("../src/ui/DatePicker.js");
const { renderMuscleGroupPicker } = await import("../src/ui/fitness/MuscleGroupPicker.js");

function makeState() {
  return {
    preset: "blank",
    challenge: { startDate: "2026-12-20", lengthDays: 30, status: "active" },
    settings: {
      displayName: "Alex",
      challengeLength: 30,
      welcomeFocus: "both",
      appMode: "simple",
      hustleMode: "outreach",
      buildDays: [1, 2, 3, 4, 5],
      lastBackupAt: new Date().toISOString(),
    },
    fitnessSettings: {
      preferredUnit: "lb",
      equipmentAvailable: ["bodyweight"],
      experienceLevel: "beginner",
      splitType: "ppl",
      sessionMinutes: 60,
      goal: "build_muscle",
      trainWhy: ["structure"],
      prefsCaptured: true,
    },
    fitnessLog: [
      {
        id: "ws-1",
        date: "2026-12-30",
        exercises: [
          {
            id: "ex-1",
            name: "Push-Up",
            muscleGroup: "chest",
            sets: [{ id: "s1", weight: 0, reps: 10, unit: "lb", done: true }],
          },
        ],
      },
    ],
    completions: {},
    workOverrides: {},
    outreachLog: [],
    uberLog: [],
  };
}

function assertModalFrame(html, name, expectedFooterTerms = [], { role = "dialog" } = {}) {
  assert.ok(html && html.length > 0, `${name} rendered non-empty HTML`);
  assert.match(html, /class="[^"]*\bmodal-head\b/, `${name} has modal-head`);
  assert.match(html, /class="[^"]*\bmodal-body\b/, `${name} has modal-body`);
  assert.match(html, /class="[^"]*\bmodal-footer\b/, `${name} has modal-footer`);

  const roleRe = new RegExp(`role="${role}"[^>]*aria-labelledby="([^"]+)"`);
  const match = html.match(roleRe);
  assert.ok(match, `${name} has role="${role}" with aria-labelledby`);
  const labelId = match[1];
  assert.match(html, new RegExp(`id="${labelId}"`), `${name} has element with id="${labelId}"`);

  const headStart = html.indexOf("modal-head");
  const bodyStart = html.indexOf("modal-body");
  const footerStart = html.indexOf("modal-footer");
  assert.ok(headStart >= 0 && bodyStart > headStart && footerStart > bodyStart, `${name} orders head -> body -> footer`);

  const headSlice = html.slice(headStart, bodyStart);
  const footerSlice = html.slice(footerStart);
  assert.doesNotMatch(headSlice, /data-action="close-modal"/, `${name} has no duplicate close-modal button in head`);
  for (const term of expectedFooterTerms) {
    assert.ok(
      term instanceof RegExp ? term.test(footerSlice) : footerSlice.includes(term),
      `${name} footer contains ${term}`
    );
  }
}

test("every modal renderer emits unified frame, aria-labelledby, and outcome footer labels", () => {
  const s = makeState();
  const celebratePayload = { date: "2026-12-30", doneCore: 4, coreCount: 4 };
  const wcPayload = {
    mode: "completed",
    tier: "pr",
    sessionId: "ws-1",
    exerciseName: "Bench Press",
    previousValue: "135 lb",
    newValue: "145 lb",
    exerciseCount: 4,
    setCount: 12,
    totalVolume: 3000,
    unit: "lb",
    durationMinutes: 45,
    muscleGroups: ["chest"],
  };
  const profiles = [{ id: "p1", displayName: "Alex", preset: "blank", active: true }];

  assertModalFrame(renderCommitModal(s), "Commit", ["Back", "Lock in for 30 days"]);
  assertModalFrame(renderCelebrate(celebratePayload, s), "Celebrate", ["Share proof", "Keep moving"]);
  assertModalFrame(dirA.renderCelebrate(celebratePayload, s), "Dir A Celebrate", ["Share today's proof", "Done"]);
  assertModalFrame(dirB.renderCelebrate(celebratePayload, s), "Dir B Celebrate", ["SHARE TODAY'S PROOF", "DONE"]);
  assertModalFrame(dirC.renderCelebrate(celebratePayload, s), "Dir C Celebrate", ["Share today's proof", "Done"]);
  assertModalFrame(renderWorkoutCompletion(wcPayload, {}), "WorkoutCompletion PR", ["Share this PR", "View full session", "Done"]);
  assertModalFrame(renderTipsModal(s, { tipsTrack: "today" }), "Tips", ["Close", "Next tip"]);
  assertModalFrame(renderWelcomeModal({ welcomeStep: 1, welcomeFocus: "both" }, s), "Welcome 1", ["Continue to your week"]);
  assertModalFrame(renderWelcomeModal({ welcomeStep: 2, setupBuildDays: [1, 2], welcomeFocus: "both" }, s), "Welcome 2", ["Continue to gear + length"]);
  assertModalFrame(renderWelcomeModal({ welcomeStep: 3, welcomeEquipment: ["bodyweight"], welcomeFocus: "both" }, s), "Welcome 3", ["Start my track"]);
  assertModalFrame(renderPrivacyModal({ fromEntry: false }), "Privacy", ["Close"]);
  assertModalFrame(renderPrivacyModal({ fromEntry: true }), "Privacy (fromEntry)", ["Back"]);
  assertModalFrame(
    renderConfirmModal({ confirmDialog: { title: "Sure?", message: "Confirm it", cancelLabel: "Keep", confirmLabel: "Do it" } }),
    "Confirm",
    ["Keep", "Do it"]
  );
  assertModalFrame(renderEditConfirmModal(), "EditConfirm", ["Discard edit", "Save edit"]);
  assertModalFrame(renderBlockEditorModal({ selectedDay: 1, editingBlock: { index: -1, day: 1, date: "2026-12-30", label: "" } }), "BlockEditor", ["Cancel", "Save block"]);
  assertModalFrame(renderShiftSheet({ shiftSheetDate: "2026-12-30" }, s), "ShiftSheet", ["Cancel", "Save shift", "Clear shift"]);
  assertModalFrame(renderProfileEditorModal({ editingProfile: { id: "p1", displayName: "Alex" } }, profiles), "ProfileEditor", ["Cancel", "Save"]);
  assertModalFrame(renderDeleteProfileModal({ deletingProfile: { id: "p1", displayName: "Alex" } }), "DeleteProfile", ["Cancel", "Remove"]);
  assertModalFrame(
    renderImportPreviewModal(
      { pendingImport: { version: 4, profileCount: 1, profileNames: ["Alex"], completionDays: 2, workouts: 1, moneyEntries: 0, outreachEntries: 0 } },
      profiles
    ),
    "ImportPreview",
    ["Export current data first", "Cancel", "Replace with backup"]
  );
  assertModalFrame(renderResetConfirmModal(s), "ResetConfirm", ["Export JSON first", "Cancel", "Reset app"]);
  assertModalFrame(renderRestartOnboardingModal(s), "RestartOnboarding", ["Export JSON first", "Cancel", "Restart"]);
  assertModalFrame(renderUberEditorModal({ editingUber: { id: "", date: "2026-12-30", miles: "", earnings: "" } }, s), "UberEditor new", ["Cancel", "Save"]);
  assertModalFrame(renderUberEditorModal({ editingUber: { id: "u1", date: "2026-12-30", miles: 10, earnings: 25 } }, s), "UberEditor edit", ["Cancel", "Save", "Delete"]);
  assertModalFrame(renderOutreachEditorModal({ editingOutreach: { id: "", date: "2026-12-30", who: "" } }, s), "OutreachEditor new", ["Cancel", "Save"]);
  assertModalFrame(renderOutreachEditorModal({ editingOutreach: { id: "o1", date: "2026-12-30", who: "Sam" } }, s), "OutreachEditor edit", ["Cancel", "Save", "Delete"]);
  assertModalFrame(renderHustleEditorModal(s, { hustleEditorTab: "brief" }), "HustleEditor", ["Done"]);
  assertModalFrame(renderAddExerciseModal({ fitnessAddSession: "ws-1" }, s.fitnessSettings), "AddExercise", ["Cancel"]);
  assertModalFrame(renderWorkoutDetailModal(s, { viewingWorkoutId: "missing" }), "WorkoutDetail empty", ["Close"]);
  assertModalFrame(renderWorkoutDetailModal(s, { viewingWorkoutId: "ws-1" }), "WorkoutDetail populated", ["Close", "Share this session", "Delete session"]);
  assertModalFrame(renderFitnessPrefsModal({ fitnessPrefsMode: "build" }, s), "FitnessPrefs", ["Cancel", "Continue"]);
  assertModalFrame(renderWorkoutBuilderModal({ selectedMuscleGroups: ["chest"], workoutBuilderFromSetup: true }, s), "WorkoutBuilder fromSetup", ["Cancel", "Save · 1 muscle group", "Add single exercise instead"]);
  assertModalFrame(renderExerciseMenu({ sessionId: "ws-1", exerciseId: "ex-1", setId: "s1", name: "Push-Up" }, s.fitnessSettings), "ExerciseMenu", ["Cancel"], { role: "menu" });

  // DatePicker popover frame + aria-labelledby + Close/Today footer
  const dp = renderDateField({ id: "test-date", value: "2026-12-30", label: "Date" });
  assert.match(dp, /role="dialog"\s+aria-modal="false"\s+aria-labelledby="test-date-popover-title"/);
  assert.match(dp, /id="test-date-popover-title"/);
  assert.match(dp, /class="date-cal-head"/);
  assert.match(dp, /class="date-cal-body"/);
  assert.match(dp, /class="date-cal-foot"/);
  assert.match(dp, /data-action="date-cal-close"[^>]*>Close</);
  assert.match(dp, /data-action="date-cal-today"[^>]*>Today</);
});

test("CSS enforces unified modal frame, safe-area padding, DatePicker bottom sheet, and no short-landscape whole-sheet scroll", () => {
  const backdrop = styleCss.match(/\.modal-backdrop\s*\{([^}]*)\}/);
  assert.ok(backdrop);
  assert.match(backdrop[1], /box-sizing:\s*border-box/);
  assert.match(backdrop[1], /env\(safe-area-inset-top/);
  assert.match(backdrop[1], /env\(safe-area-inset-bottom/);

  const sheet = styleCss.match(/\.modal-sheet\s*\{([^}]*)\}/);
  assert.ok(sheet);
  assert.match(sheet[1], /display:\s*flex/);
  assert.match(sheet[1], /flex-direction:\s*column/);
  assert.match(sheet[1], /overflow:\s*hidden/);
  assert.match(sheet[1], /max-height:\s*100%/);

  assert.match(styleCss, /\.modal-body,\s*\.modal-scroll-inner\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(styleCss, /\.modal-footer\s*\{[^}]*flex:\s*0 0 auto/);

  const shortLandscape = styleCss.match(/@media \(max-height: 500px\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(shortLandscape);
  const shortSheet = shortLandscape[1].match(/\.modal-sheet,\s*\.modal-sheet\.modal-scroll-body\s*\{([^}]*)\}/);
  assert.ok(shortSheet);
  assert.match(shortSheet[1], /overflow:\s*hidden/);
  assert.doesNotMatch(shortSheet[1], /overflow-y:\s*auto/);
  const shortBody = shortLandscape[1].match(/\.modal-body,\s*\.modal-sheet\.modal-scroll-body \.modal-scroll-inner\s*\{([^}]*)\}/);
  assert.ok(shortBody);
  assert.match(shortBody[1], /overflow-y:\s*auto/);
  assert.doesNotMatch(shortLandscape[1], /overflow-y:\s*visible/);

  const dirShortLandscape = directionsCss.match(/@media \(max-height: 500px\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(dirShortLandscape);
  assert.match(dirShortLandscape[1], /overflow:\s*hidden/);
  assert.doesNotMatch(dirShortLandscape[1], /overflow-y:\s*auto/);

  assert.match(directionsCss, /html\[data-direction\] \.modal-backdrop\s*\{[^}]*calc\(56px \+ env\(safe-area-inset-top/);
  assert.doesNotMatch(daylightCss, /workout-builder-modal\s*\{[^}]*overflow-y:\s*auto/);
  assert.doesNotMatch(daylightCss, /workout-builder-modal \.modal-scroll-inner\s*\{[^}]*overflow:\s*visible/);

  assert.match(styleCss, /\.date-popover\s*\{[^}]*position:\s*fixed[^}]*z-index:\s*80/);
  assert.match(styleCss, /@media \(max-width: 380px\)\s*\{[\s\S]*\.date-popover\s*\{[^}]*width:\s*100vw[^}]*padding-inline:\s*2px/);
  assert.match(styleCss, /\.date-cal-day\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px/);
  assert.match(styleCss, /\.muscle-map-interactive\s*\{[^}]*width:\s*min\(10\.5rem,\s*58vw\)/);
});

test("MUSCLE_PRESETS and MuscleGroupPicker support unified presets, search filter, clear all, and live summary", () => {
  assert.deepEqual(MUSCLE_PRESETS.push, ["chest", "shoulders", "triceps", "abs"]);
  assert.deepEqual(MUSCLE_PRESETS.pull, ["back", "biceps", "traps", "forearms"]);
  assert.deepEqual(MUSCLE_PRESETS.legs, ["quads", "hamstrings", "glutes", "calves", "lower_back"]);
  assert.deepEqual(MUSCLE_PRESETS.upper, ["chest", "back", "shoulders", "biceps", "triceps"]);
  assert.deepEqual(MUSCLE_PRESETS.full, MAIN_MUSCLE_GROUPS.map((g) => g.id));
  assert.ok(PPL_PRESETS && UL_PRESETS && CALISTHENICS_PRESETS && HIIT_PRESETS);

  const s = makeState();
  const emptyHtml = renderMuscleGroupPicker({ selectedMuscleGroups: [], muscleSearch: "" }, s);
  assert.match(emptyHtml, /id="muscle-search"[^>]*type="search"|type="search"[^>]*id="muscle-search"/);
  assert.match(emptyHtml, /data-action="muscle-search-clear"[^>]*disabled/);
  assert.match(emptyHtml, /data-action="muscle-clear-all"[^>]*disabled/);
  assert.match(emptyHtml, /class="muscle-selected-summary"[^>]*aria-live="polite"[^>]*title="None selected"/);
  assert.match(emptyHtml, />None selected</);
  for (const id of ["push", "pull", "legs", "upper", "full"]) {
    assert.match(emptyHtml, new RegExp(`data-action="muscle-preset" data-preset="${id}" aria-pressed="false"`));
  }

  const pushHtml = renderMuscleGroupPicker({ selectedMuscleGroups: [...MUSCLE_PRESETS.push], muscleSearch: "" }, s);
  assert.match(pushHtml, /data-action="muscle-preset" data-preset="push" aria-pressed="true"/);
  assert.match(pushHtml, /data-action="muscle-preset" data-preset="pull" aria-pressed="false"/);
  assert.match(pushHtml, /4 selected: Chest, Shoulders, Triceps, Abs/);
  assert.match(pushHtml, /data-pick-source="chip" aria-pressed="true"/);
  assert.doesNotMatch(pushHtml, /data-action="muscle-clear-all"[^>]*disabled/);

  const filteredHtml = renderMuscleGroupPicker({ selectedMuscleGroups: [], muscleSearch: "lower back" }, s);
  assert.match(filteredHtml, /data-group="lower_back"[^>]*aria-pressed="false"\s*>/);
  assert.match(filteredHtml, /data-group="chest"[^>]*aria-pressed="false"\s+hidden>/);

  const synHtml = renderMuscleGroupPicker({ selectedMuscleGroups: [], muscleSearch: "pecs" }, s);
  assert.match(synHtml, /data-group="chest"[^>]*aria-pressed="false"\s*>/);
  assert.match(synHtml, /data-group="quads"[^>]*aria-pressed="false"\s+hidden>/);

  const modHtml = renderMuscleGroupPicker({ selectedMuscleGroups: ["chest", "shoulders"], musclePresetBase: "push", muscleSearch: "" }, s);
  assert.match(modHtml, /Push · modified/);

  const noneMatchHtml = renderMuscleGroupPicker({ selectedMuscleGroups: [], muscleSearch: "zzz" }, s);
  assert.match(noneMatchHtml, /No muscle groups match 'zzz'\./);
  assert.doesNotMatch(noneMatchHtml, /class="muscle-search-empty[^"]*"\s+hidden>/);

  const builderHtml = renderWorkoutBuilderModal({ selectedMuscleGroups: [] }, s);
  assert.doesNotMatch(builderHtml, /workout-builder-preset/);
  assert.doesNotMatch(builderHtml, /or build custom/);
});

test("main.js Escape key and focus trap cover DatePicker, ExerciseMenu, Celebrate, Commit, Welcome, and inline menus", () => {
  assert.match(mainJs, /action === "date-cal-close"/);
  assert.match(mainJs, /action === "muscle-preset"/);
  assert.match(mainJs, /action === "muscle-clear-all"/);
  assert.match(mainJs, /el\?\.dataset\?\.action === "muscle-search"/);
  assert.match(mainJs, /ui\.celebrate[\s\S]*?`celebrate:\$\{ui\.celebrate\.type \|\| "day"\}`/);
  assert.match(mainJs, /ui\.openExerciseMenu[\s\S]*?"exercise-menu"/);
  assert.match(mainJs, /function getActiveTrapContainer\(\)/);
  assert.match(mainJs, /\.date-field\.is-open \.date-popover:not\(\[hidden\]\)/);
  assert.match(mainJs, /\.celebrate\[role="dialog"\]/);
  assert.match(mainJs, /\.exercise-menu-sheet\[role="menu"\]/);
  assert.match(mainJs, /if \(ui\.openExerciseMenu\)/);
  assert.match(mainJs, /if \(ui\.celebrate\)/);
  assert.match(mainJs, /if \(commitOpen\)/);
  assert.match(mainJs, /if \(ui\.fitnessSessionMenuOpen \|\| ui\.openBlockMenuIndex != null\)/);
});

test("Pick muscles: Back+presets in pinned header, Cancel/Save footer, entry reset, Pull toggle, chip no-jump", () => {
  const s = makeState();
  const direct = renderWorkoutBuilderModal({ selectedMuscleGroups: [...MUSCLE_PRESETS.pull] }, s);
  const head = direct.slice(direct.indexOf("workout-builder-head"), direct.indexOf("modal-scroll-inner"));
  assert.match(head, /data-action="workout-builder-back"[^>]*>Back</);
  for (const id of ["push", "pull", "legs", "upper", "full"]) {
    assert.match(head, new RegExp(`data-action="muscle-preset" data-preset="${id}"`));
  }
  assert.match(head, /data-preset="pull" aria-pressed="true"/);
  const body = direct.slice(direct.indexOf("modal-scroll-inner"), direct.indexOf("workout-builder-footer"));
  assert.doesNotMatch(body, /data-action="muscle-preset"/, "presets not duplicated in scroll body");
  const footer = direct.slice(direct.indexOf("workout-builder-footer"));
  assert.match(footer, /data-action="close-modal"[^>]*>Cancel</);
  assert.match(footer, /data-action="save-workout-plan"/);

  // Entry scroll reset + preset reclick clears + chip-remove same-group cell focus.
  assert.match(mainJs, /modalJustOpened && activeModal === "workout-builder"/);
  assert.match(mainJs, /resetBuilderScroll/);
  assert.match(mainJs, /toggleMusclePresetSelection\(/);
  assert.match(mainJs, /aria-pressed/);
  assert.match(mainJs, /alreadyActive \? "custom" : preset/);
  assert.match(mainJs, /pickSource === "chip" && removing/);
  assert.match(mainJs, /preferMusclePickerPatch = true/);
  assert.match(mainJs, /patchMusclePicker\(app, ui, state\)/);
  assert.match(mainJs, /if \(!ui\.workoutBuilderFromSetup\) \{\s*setUi\(\{ modal: null/);

  // Pinned regions + full-height sheet, one scroll body.
  assert.match(styleCss, /\.workout-builder-modal \{\s*height: 100%;\s*max-height: 100%;/);
  assert.match(styleCss, /\.workout-builder-head,\s*\.workout-builder-footer \{[^}]*flex: 0 0 auto/);
  assert.match(styleCss, /\.workout-builder-modal \.modal-scroll-inner \{[^}]*overflow-y: auto/);
});

test("preset reclick clears despite order, duplicates, aliases, and pressed drift", () => {
  for (const id of ["push", "pull", "legs", "upper", "full"]) {
    const first = toggleMusclePresetSelection([], id);
    assert.equal(first.active, false, id);
    assert.deepEqual(first.next, MUSCLE_PRESETS[id], id);
    const second = toggleMusclePresetSelection(first.next, id, { pressed: true });
    assert.equal(second.active, true, id);
    assert.deepEqual(second.next, [], id);
  }
  // Drifted selections that broke exact length+includes live:
  assert.equal(isMusclePresetActive(["forearms", "back", "biceps", "traps", "back"], "pull"), true);
  assert.deepEqual(toggleMusclePresetSelection(["lower back", "quads", "hamstrings", "glutes", "calves"], "legs").next, []);
  assert.deepEqual(toggleMusclePresetSelection(["chest", "shoulders", "triceps", "core"], "push").next, []);
  // Visibly pressed + superset still clears; unpressed superset reapplies exact.
  assert.deepEqual(toggleMusclePresetSelection([...MUSCLE_PRESETS.pull, "abs"], "pull", { pressed: true }).next, []);
  assert.deepEqual(toggleMusclePresetSelection([...MUSCLE_PRESETS.pull, "abs"], "pull").next, MUSCLE_PRESETS.pull);
  assert.equal(isMusclePresetActive(["back", "biceps"], "pull", { pressed: true }), false);
});
