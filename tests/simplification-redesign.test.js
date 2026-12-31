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
          export function renderMuscleGridIcon(groupId, cls, opts) { return \`<svg data-mock-grid="\${groupId}" data-selected="\${opts?.selected ?? true}"></svg>\`; }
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
const stripHtml = (html) => String(html || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const store = await import("../src/store.js");
const { renderNav, visibleTabs, tabLabelFor } = await import("../src/ui/Nav.js");
const { hashForTab, resolveHashRoute } = await import("../src/router.js");
const { renderStrangerEntry, renderWelcomeModal } = await import("../src/ui/Welcome.js");
const { renderFreelance } = await import("../src/ui/Freelance.js");
const { renderProof } = await import("../src/ui/Proof.js");
const { renderProfile, renderImportPreviewModal, renderResetConfirmModal, renderRestartOnboardingModal } = await import("../src/ui/Profile.js");
const { renderPrivacyModal } = await import("../src/ui/Privacy.js");
const { coachHints } = await import("../src/coach.js");
const dirC = await import("../src/directions/c.js");
const {
  describeMusclePresetState,
  matchesMuscleQuery,
  countMusclesBySide,
  renderMuscleGroupPicker,
  renderInteractiveMapStage,
  patchMusclePicker,
} = await import("../src/ui/fitness/MuscleGroupPicker.js");
const { renderWorkoutBuilderModal } = await import("../src/ui/fitness/WorkoutBuilderModal.js");
const { MUSCLE_PRESETS } = await import("../src/fitness.js");

function makeSampleState() {
  const base = store.defaultProfileData();
  return {
    ...base,
    id: "p-sample",
    preset: "marco",
    createdAt: "2026-12-01T12:00:00.000Z",
    day30Answers: {
      q0: { status: "no", note: "" },
      q1: { status: "no", note: "" },
      q2: { status: "no", note: "" },
      q3: { status: "no", note: "" },
      q4: { status: "no", note: "" },
    },
  };
}

function makeBlankState() {
  const base = store.defaultProfileData();
  return {
    ...base,
    id: "p-blank",
    preset: "blank",
    createdAt: "2026-12-01T12:00:00.000Z",
    uberLog: [],
    outreachLog: [],
    hustleChecks: {},
    challenge: { startDate: "2026-12-01", lengthDays: 30, status: "active" },
    day30Answers: {
      q0: { status: "no", note: "" },
      q1: { status: "no", note: "" },
      q2: { status: "no", note: "" },
      q3: { status: "no", note: "" },
      q4: { status: "no", note: "" },
    },
    settings: {
      ...base.settings,
      displayName: "Alex",
      appMode: "full",
      welcomeFocus: "both",
      modulesUnlocked: { fitness: true, hustle: true, miles: true },
    },
  };
}

test("Simplification 1: zero visible Hustle, Miles, Money, outreach, or side-income across all surfaces (blank + sample)", () => {
  const bannedText = /\b(hustle|miles|money|outreach|side-income|side income|app mode)\b/i;
  const bannedActions = /data-action="(open-miles|open-hustle-flow|set-app-mode|welcome-app-mode|toggle-profile-limits|profile-miles|set-hustle-mode|hustle-view|hustle-tab|add-uber|add-outreach)"/;

  for (const [label, s] of [["sample", makeSampleState()], ["blank", makeBlankState()]]) {
    const surfaces = {
      nav: renderNav("today", s),
      entry: dirC.renderEntry({}, s),
      strangerEntry: renderStrangerEntry(),
      welcome1: renderWelcomeModal({ welcomeStep: 1, welcomeFocus: "both" }, s),
      welcome2: renderWelcomeModal({ welcomeStep: 2, welcomeFocus: "both", setupBuildDays: [1, 2, 3] }, s),
      welcome3: renderWelcomeModal({ welcomeStep: 3, welcomeFocus: "both", welcomeEquipment: ["bodyweight"] }, s),
      todayTrack: dirC.renderToday(s, { todayMode: "track" }),
      todayEdit: dirC.renderToday(s, { todayMode: "edit" }),
      trainFitness: renderFreelance(s, { hustleView: "fitness" }),
      trainHustleForced: renderFreelance(s, { hustleView: "hustle" }),
      proof: renderProof(s, { day30SectionOpen: true, day30Coach: true }),
      proofC: dirC.renderProof(s, { day30SectionOpen: true, day30Coach: true }),
      profile: renderProfile(s, { profileLimitsOpen: true, profileChallengeOpen: true }, [{ id: s.id, preset: s.preset, displayName: "Track", active: true }]),
      importPreview: renderImportPreviewModal({ pendingImport: { version: 4, profileCount: 1, profileNames: ["Alex"], completionDays: 2, workouts: 1, moneyEntries: 5, outreachEntries: 3 } }, []),
      resetConfirm: renderResetConfirmModal(s),
      restartOnboarding: renderRestartOnboardingModal(s),
      privacy: renderPrivacyModal({ fromEntry: false }),
    };

    for (const [name, html] of Object.entries(surfaces)) {
      const visible = stripHtml(html);
      assert.doesNotMatch(visible, bannedText, `${label}/${name} leaked banned text: ${visible.match(bannedText)?.[0]}`);
      assert.doesNotMatch(html, bannedActions, `${label}/${name} leaked banned action`);
    }

    const hints = coachHints(s);
    assert.ok(!hints.some((h) => h.id === "monday-flow" || h.id === "miles-soft"), `${label} coach hints exclude hustle/miles`);
    assert.ok(!hints.some((h) => h.action === "open-hustle-flow" || h.action === "open-miles"), `${label} coach actions exclude hustle/miles`);
  }

  // Legacy files remain on disk (no deletions)
  for (const rel of [
    "src/hustle-packs.js",
    "src/hustle-playbook.js",
    "src/uber.js",
    "src/ui/Miles.js",
    "src/ui/HustleEditor.js",
    "content/freelance.playbook.json",
  ]) {
    assert.ok(fs.existsSync(new URL(`../${rel}`, import.meta.url)), `legacy file preserved: ${rel}`);
  }
});

test("Simplification 1: hash routes #hustle, #miles, #money fall back safely with zero leak", () => {
  const withFitness = makeBlankState();
  const schedOnly = makeBlankState();
  schedOnly.settings.welcomeFocus = "schedule";
  schedOnly.settings.modulesUnlocked = { fitness: false, hustle: true, miles: true };

  assert.deepEqual(visibleTabs(withFitness).map((t) => t.label), ["Today", "Train", "Proof", "Profile"]);
  assert.deepEqual(visibleTabs(schedOnly).map((t) => t.label), ["Today", "Proof", "Profile"]);
  assert.equal(tabLabelFor("miles", withFitness), "Today");
  assert.equal(hashForTab("miles", withFitness), "#today");
  assert.equal(hashForTab("freelance", withFitness), "#train");
  assert.equal(hashForTab("freelance", schedOnly), "#today");

  assert.equal(resolveHashRoute("#hustle", withFitness).canonicalHash, "#train");
  assert.equal(resolveHashRoute("#hustle", withFitness).redirected, true);
  assert.equal(resolveHashRoute("#hustle", schedOnly).canonicalHash, "#today");
  assert.equal(resolveHashRoute("#hustle", schedOnly).redirected, true);
  assert.equal(resolveHashRoute("#miles", withFitness).canonicalHash, "#today");
  assert.equal(resolveHashRoute("#miles", withFitness).redirected, true);
  assert.equal(resolveHashRoute("#money", withFitness).canonicalHash, "#today");
  assert.equal(resolveHashRoute("#money", withFitness).redirected, true);
  // Unknown hash still triggers branded 404 notice
  assert.equal(resolveHashRoute("#not-a-real-page", withFitness).valid, false);
});

test("Simplification 1: export/import silently preserves uberLog, outreachLog, hustleChecks, and playbook data", () => {
  memStorage.clear();
  store.loadState();
  store.finishOnboarding({ displayName: "Marco", focus: "both", blockPreset: "morning" });

  // Inject legacy stored data directly into active state before export
  store.state.uberLog = [{ id: "u1", date: "2026-12-20", miles: 42, earnings: 88 }];
  store.state.outreachLog = [{ id: "o1", date: "2026-12-21", who: "Cafe", channel: "dm", status: "sent", note: "test" }];
  store.state.hustleChecks = { "flow-research": true, "flow-post": true };
  store.state.settings.uberSoftStop = 350;
  store.state.settings.uberCap = 450;
  store.state.settings.hustlePlaybook = { niche: "Local gyms", positioning: "Fast sites" };

  const exported = store.exportBackup();
  const parsed = JSON.parse(exported);
  const active = parsed.profiles[parsed.activeProfileId];
  assert.equal(active.uberLog.length, 1);
  assert.equal(active.uberLog[0].miles, 42);
  assert.equal(active.outreachLog.length, 1);
  assert.equal(active.outreachLog[0].who, "Cafe");
  assert.equal(active.hustleChecks["flow-research"], true);
  assert.equal(active.settings.uberSoftStop, 350);
  assert.equal(active.settings.uberCap, 450);
  assert.equal(active.settings.hustlePlaybook.niche, "Local gyms");

  // Re-import into fresh storage and verify preservation
  memStorage.clear();
  store.loadState();
  store.importBackup(exported);
  assert.equal(store.state.uberLog[0].earnings, 88);
  assert.equal(store.state.outreachLog[0].channel, "dm");
  assert.equal(store.state.hustleChecks["flow-post"], true);
  assert.equal(store.state.settings.uberSoftStop, 350);
  assert.equal(store.state.settings.uberCap, 450);
  assert.equal(store.state.settings.hustlePlaybook.positioning, "Fast sites");
});

test("Simplification 2: Daylight C spacing scale, ruled transparent panels, one-layer segments, and zero accent borders", () => {
  const daylight = read("src/directions/daylight.css");
  for (const token of ["--space-1: 4px", "--space-2: 8px", "--space-3: 12px", "--space-4: 16px", "--space-6: 24px", "--space-8: 32px", "--space-10: 40px"]) {
    assert.ok(daylight.includes(token), `missing spacing token ${token}`);
  }
  assert.match(daylight, /padding:\s*var\(--space-6\)\s+0/);
  assert.match(daylight, /grid-template-columns:\s*repeat\(7,\s*minmax\(44px,\s*1fr\)\)/);
  assert.match(daylight, /\.modal-footer\s*\{[^}]*gap:\s*var\(--space-3\)/);
  assert.match(daylight, /\.modal-footer-row\s*\{[^}]*gap:\s*var\(--space-3\)/);
  assert.match(daylight, /\.muscle-selected-row[\s\S]*?gap:\s*var\(--space-2\)/);
  assert.match(daylight, /\.fitness-exercise-card[\s\S]*?background:\s*transparent/);
  assert.doesNotMatch(daylight, /border-left\s*:|border-right\s*:|border-inline/i);
});

test("Simplification 3: anatomical dilated paths, flanking labels, synonyms, modified presets, badges, and 56px thumb-only rows", () => {
  const muscleMap = read("src/ui/MuscleMap.js");
  assert.match(muscleMap, /muscle-hit-dilated/);
  assert.match(muscleMap, /muscle-hit-exact/);
  assert.match(muscleMap, /DILATED_STROKE_WIDTH = "120"/);
  assert.match(muscleMap, /pointer-events", "stroke"/);
  assert.match(muscleMap, /pointer-events", "fill"/);
  assert.doesNotMatch(muscleMap, /HIT_CENTRES|HIT_SIZE|<rect/);

  const mainJs = read("src/main.js");
  assert.doesNotMatch(mainJs, /dataset\.cx|dataset\.cy/);
  assert.equal(typeof patchMusclePicker, "function");

  // Front / Back flanking label buttons
  const frontStage = renderInteractiveMapStage(["chest", "abs"], "front");
  assert.equal((frontStage.match(/data-pick-source="map-label"/g) || []).length, 9);
  const backStage = renderInteractiveMapStage(["back", "glutes"], "back");
  assert.equal((backStage.match(/data-pick-source="map-label"/g) || []).length, 10);

  // Synonyms
  assert.equal(matchesMuscleQuery({ id: "chest", label: "Chest" }, "pecs"), true);
  assert.equal(matchesMuscleQuery({ id: "back", label: "Back" }, "lats"), true);
  assert.equal(matchesMuscleQuery({ id: "shoulders", label: "Shoulders" }, "delts"), true);
  assert.equal(matchesMuscleQuery({ id: "abs", label: "Abs" }, "core"), true);
  assert.equal(matchesMuscleQuery({ id: "hamstrings", label: "Hamstrings" }, "hams"), true);
  assert.equal(matchesMuscleQuery({ id: "glutes", label: "Glutes" }, "butt"), true);
  assert.equal(matchesMuscleQuery({ id: "forearms", label: "Forearms" }, "pecs"), false);

  // Modified preset label
  assert.deepEqual(describeMusclePresetState([...MUSCLE_PRESETS.push], "push"), { activePreset: "push", modified: false, label: "Push" });
  assert.deepEqual(describeMusclePresetState(["chest", "shoulders"], "push"), { activePreset: null, modified: true, label: "Push · modified" });
  assert.deepEqual(describeMusclePresetState([], "push"), { activePreset: null, modified: false, label: "" });

  // Front/Back counts
  assert.deepEqual(countMusclesBySide(["chest", "back", "shoulders"]), { front: 2, back: 2 });

  // Selected bar clear disabled at 0, enabled at >0; thumb-only green state flag
  const s = makeBlankState();
  const html0 = renderMuscleGroupPicker({ selectedMuscleGroups: [], muscleSearch: "", muscleMapSide: "front" }, s);
  assert.match(html0, /data-action="muscle-clear-all"[^>]*disabled/);
  assert.match(html0, /data-action="muscle-search-clear"[^>]*disabled/);
  assert.match(html0, /data-side-count="front"[^>]*>0</);
  assert.match(html0, /data-side-count="back"[^>]*>0</);
  assert.match(html0, /data-mock-grid="chest" data-selected="false"/);

  const html1 = renderWorkoutBuilderModal({ selectedMuscleGroups: ["chest", "back"], musclePresetBase: "push", muscleSearch: "pecs", muscleMapSide: "front" }, s);
  assert.match(html1, /Push · modified/);
  assert.doesNotMatch(html1, /data-action="muscle-clear-all"[^>]*disabled/);
  assert.doesNotMatch(html1, /data-action="muscle-search-clear"[^>]*disabled/);
  assert.match(html1, /data-action="muscle-search-clear"[^>]*>Clear search<\/button>/);
  assert.match(html1, /data-action="muscle-clear-all"[^>]*>Clear selected<\/button>/);
  assert.match(html1, /data-side-count="front"[^>]*>1</);
  assert.match(html1, /data-side-count="back"[^>]*>1</);
  assert.match(html1, /data-mock-grid="chest" data-selected="true"/);

  // 56px row, constant font-weight, transparent selected row
  const style = read("src/style.css");
  assert.match(style, /\.muscle-pick-cell\s*\{[^}]*height:\s*56px;[^}]*min-height:\s*56px;/);
  assert.match(style, /\.muscle-pick-cell\.is-selected\s*\{[^}]*background:\s*transparent;[^}]*font-weight:\s*600;/);
  assert.match(style, /\.muscle-map-label-btn\s*\{[^}]*min-width:\s*48px;[^}]*min-height:\s*48px;/);
});

test("Lane 6 defects: tablet map labels fit, chip-remove focus, stable footer", () => {
  const style = read("src/style.css");
  const daylight = read("src/directions/daylight.css");
  const mainJs = read("src/main.js");

  // 1. Enlarged map columns wait for the 520px sheet at 1024px; at 768px
  // the sheet is still 440px and the 120+168+120 minimums clipped the
  // right label column by 19px.
  assert.match(
    style,
    /@media \(min-width: 1024px\) \{\s*\.muscle-map-layout \{\s*grid-template-columns: minmax\(120px, 1fr\) minmax\(168px, 210px\) minmax\(120px, 1fr\);/
  );
  assert.doesNotMatch(
    style,
    /@media \(min-width: 640px\) \{\s*\.muscle-map-layout/
  );

  // 2. Removing a chip focuses the same group's cell, never the next chip.
  const chipBranch = mainJs.slice(
    mainJs.indexOf('if (pickSource === "chip" && removing)'),
    mainJs.indexOf('} else if (pickSource === "map")')
  );
  assert.match(chipBranch, /data-group="\$\{CSS\.escape\(group\)\}"\]\[data-pick-source="cell"\]/);
  assert.doesNotMatch(chipBranch, /neighbour|data-pick-source="chip"/);

  // 3. Footer height stable 0 -> N: Save label one line, hint slot keeps
  // one margin/font/line-height in empty and filled states.
  assert.match(
    style,
    /\.workout-builder-footer \.modal-footer-row > \.btn \{\s*white-space: nowrap;/
  );
  assert.match(
    style,
    /\.workout-builder-footer \.modal-footer-row > \[data-action="save-workout-plan"\] \{[^}]*flex: 1\.6 1 0;[^}]*padding-inline: 0\.5rem;/
  );
  assert.match(
    style,
    /\.workout-builder-footer \.modal-hint-slot \{[^}]*margin: 0;[^}]*font-size: 0\.8125rem;[^}]*line-height: 1\.4;[^}]*min-height: calc\(0\.8125rem \* 1\.4\);/
  );
  assert.match(
    daylight,
    /html\[data-direction="c"\] \.workout-builder-footer \.modal-hint-slot \{\s*margin-top: 0;/
  );
});

test("stale SW first load, distinct clear labels, footer chip clearance", () => {
  const mainJs = read("src/main.js");
  const style = read("src/style.css");
  assert.match(mainJs, /hadController = Boolean\(navigator\.serviceWorker\.controller\)/);
  assert.match(mainJs, /addEventListener\("controllerchange"/);
  assert.match(mainJs, /updateViaCache: "none"/);
  assert.match(style, /\.workout-builder-modal \.modal-scroll-inner \{[^}]*padding-bottom: 1\.5rem;[^}]*scroll-padding-bottom: 1\.5rem;/);
  assert.match(style, /\.muscle-selected-row \{[^}]*height: 52px;[^}]*padding-block: 0\.25rem;/);
});
