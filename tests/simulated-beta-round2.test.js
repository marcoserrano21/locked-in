import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import module from "node:module";
import { fileURLToPath } from "node:url";
module.registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".svg?raw")) {
      const text = fs.readFileSync(fileURLToPath(url.slice(0, -4)), "utf8");
      return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify(text)};` };
    }
    if (url.endsWith("/src/ui/MuscleMap.js")) {
      return { format: "module", shortCircuit: true, source: `
        export function renderMuscleMap() { return "<svg></svg>"; }
        export function renderMuscleThumb() { return ""; }
        export function renderMuscleGridIcon() { return ""; }
        export function renderHighlightBodyMap() { return "<svg></svg>"; }
        export function renderInteractiveBodyMap() { return "<svg></svg>"; }` };
    }
    return nextLoad(url, context);
  },
});

const { completionForDate, computeStreak, countSealedDays, isPreStartDate } = await import("../src/streaks.js");
const { isLateRetroactiveCheck } = await import("../src/work.js");
const { modulesForFocus, surfaceModules } = await import("../src/modules.js");
const { defaultBuildDays } = await import("../src/schedule.js");
const { visibleTabs } = await import("../src/ui/Nav.js");
const { renderWelcomeModal } = await import("../src/ui/Welcome.js");
const { renderFreelance } = await import("../src/ui/Freelance.js");
const { coachHints } = await import("../src/coach.js");
const { generateWorkoutPlan } = await import("../src/fitness-plan.js");
const { todayKey, dateKey, addDays, parseDateKey } = await import("../src/dates.js");
const mainJs = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

function shift(key, d) { return dateKey(addDays(parseDateKey(key), d)); }
function state({ focus = "both", modules = null, start = todayKey(), completions = {} } = {}) {
  const blocks = [
    { id: "wake", label: "Wake", time: "7:00 AM", soft: false },
    { id: "deep", label: "Deep work", time: "9:00 AM", soft: false },
  ];
  const schedule = {};
  for (let d = 0; d < 7; d++) schedule[String(d)] = blocks;
  return {
    preset: "blank", schedule, dateSchedules: {}, workOverrides: {}, completions,
    challenge: { startDate: start, lengthDays: 30, status: "active" },
    hustleChecks: {}, fitnessLog: [], uberLog: [], day30Answers: {}, day30Questions: [],
    settings: { displayName: "T", appMode: "simple", welcomeFocus: focus, buildDays: [1,2,3],
      ...(modules ? { modulesUnlocked: modules } : {}) },
  };
}

test("pre-start day cannot seal or count toward streak/proof", () => {
  const today = todayKey();
  const yesterday = shift(today, -1);
  const s = state({ start: today, completions: { [yesterday]: { wake: true, deep: true } } });
  assert.equal(isPreStartDate(s, yesterday), true);
  assert.equal(completionForDate(s, yesterday).complete, false);
  assert.equal(countSealedDays(s), 0);
  assert.equal(computeStreak(s), 0);
  assert.match(mainJs, /Not started · starts/);
});

test("yesterday catch-up inside track requires attestation", () => {
  const today = todayKey();
  const block = { id: "wake", label: "Wake", time: "7:00 AM", soft: false };
  const late = isLateRetroactiveCheck(block, { date: shift(today, -1), today, nowMins: 600, blocks: [block] });
  assert.equal(late.late, true);
});

test("focus gating: schedule no Train, fitness Train only, both Train only (Hustle always off)", () => {
  assert.deepEqual(modulesForFocus("schedule"), { fitness: false, hustle: false });
  assert.deepEqual(modulesForFocus("fitness"), { fitness: true, hustle: false });
  assert.deepEqual(modulesForFocus("both"), { fitness: true, hustle: false });
  const sched = state({ focus: "schedule", modules: { fitness: false, hustle: false } });
  assert.ok(!visibleTabs(sched).some((t) => t.id === "freelance"));
  const fit = state({ focus: "fitness", modules: { fitness: true, hustle: false } });
  assert.equal(visibleTabs(fit).find((t) => t.id === "freelance")?.label, "Train");
  // Hustle remains gated off even if legacy profile flags have hustle: true
  assert.equal(surfaceModules(state({ focus: "fitness", modules: { fitness: true, hustle: true } })).hustle, false);
});

test("schedule onboarding step 3 has no gear/level; fitness does", () => {
  const base = { welcomeStep: 3, welcomeName: "Theo", setupBuildDays: [1,2,3] };
  const sched = renderWelcomeModal({ ...base, welcomeFocus: "schedule" }, state({ focus: "schedule" }));
  assert.match(sched, /Track length/);
  assert.doesNotMatch(sched, /Training level|Equipment|Bodyweight only/);
  const fit = renderWelcomeModal({ ...base, welcomeFocus: "fitness" }, state({ focus: "fitness" }));
  assert.match(fit, /Training level/);
});

test("fitness-only Train view has no Hustle toggle; coach has no Hustle banner", () => {
  const fit = state({ focus: "fitness", modules: { fitness: true, hustle: false } });
  fit.fitnessSettings = { equipmentAvailable: ["bodyweight"], experienceLevel: "beginner" };
  const html = renderFreelance(fit, { hustleView: "hustle" });
  assert.doesNotMatch(html, /data-action="hustle-view"/);
  const sched = state({ focus: "schedule", modules: { fitness: false, hustle: false } });
  assert.ok(!coachHints(sched).some((h) => h.id === "monday-flow"));
});

test("beginner bodyweight plan is 4-5 exercises, sensible sets, no duplicate variants", () => {
  const plan = generateWorkoutPlan({
    selectedGroups: ["chest", "quads"], equipment: ["bodyweight"],
    experienceLevel: "beginner", goal: "build_muscle", sessionMinutes: 60,
  });
  assert.ok(plan.length >= 4 && plan.length <= 5, `got ${plan.length}: ${plan.map(p=>p.name)}`);
  assert.ok(plan.every((p) => p.sets <= 3), JSON.stringify(plan));
  const names = plan.map((p) => p.name.toLowerCase());
  assert.ok(!(names.includes("push-up") && names.includes("knee push-up")), names.join(","));
});

test("default build days start today, never yesterday", () => {
  const monday = new Date(2026, 11, 28); // Mon Dec 28 2026
  assert.deepEqual(defaultBuildDays(monday), [1, 2, 3]);
  const sunday = new Date(2026, 11, 27);
  assert.deepEqual(defaultBuildDays(sunday), [0, 1, 2]);
});

test("tooltip suppressed on narrow screens and placed beside row", () => {
  assert.match(mainJs, /window\.innerWidth < 900/);
  assert.match(mainJs, /rect\.right \+ 8/);
});

test("challenge length selected state is fill+bold with aria-pressed, sourced from challenge", () => {
  const profile = fs.readFileSync(new URL("../src/ui/Profile.js", import.meta.url), "utf8");
  assert.match(profile, /state\.challenge\?\.lengthDays \|\| s\.challengeLength/);
  assert.match(profile, /data-action="set-challenge-length" data-days="\$\{d\}" aria-pressed=/);
  assert.match(profile, /is-active accent/);
});
