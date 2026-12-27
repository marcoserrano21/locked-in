import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeStreak,
  longestStreak,
  weekSplit,
  countSealedDays,
  countDaysWithChecks,
  countBlocksDone,
  completionForDate,
} from "../src/streaks.js";
import { computeBetaInsights } from "../src/beta.js";
import { dateKey, addDays, parseDateKey } from "../src/dates.js";

function shift(base, delta) {
  return dateKey(addDays(parseDateKey(base), delta));
}

function makeState({ completions = {}, buildDays = [0, 1, 2], fitnessLog = [], celebrations = {} } = {}) {
  const dayBlocks = [
    { id: "c1", label: "Core 1", time: "8:00 AM", soft: false },
    { id: "c2", label: "Core 2", time: "10:00 AM", soft: false },
    { id: "s1", label: "Soft 1", time: "8:00 PM", soft: true },
  ];
  const schedule = {};
  for (let d = 0; d < 7; d++) schedule[String(d)] = dayBlocks;
  return {
    preset: "blank",
    schedule,
    dateSchedules: {},
    workOverrides: {},
    completions,
    celebrations,
    fitnessLog,
    settings: { displayName: "Tester", buildDays },
  };
}

test("streak and longestStreak count core-only days and ignore soft targets", () => {
  const ref = "2026-12-27";
  const completions = {
    [shift(ref, -2)]: { c1: true, c2: true }, // sealed
    [shift(ref, -1)]: { c1: true, c2: true, s1: false }, // sealed
    [ref]: { c1: true, s1: true }, // partial core (soft doesn't seal)
  };
  const state = makeState({ completions });
  assert.equal(computeStreak(state, ref), 2);
  assert.equal(longestStreak(state, ref), 2);
  assert.equal(countSealedDays(state), 2);
  assert.equal(countDaysWithChecks(state), 3);

  const todayCounts = countBlocksDone(state, ref);
  assert.equal(todayCounts.doneCore, 1);
  assert.equal(todayCounts.coreCount, 2);
  assert.equal(todayCounts.doneTotal, 2);
  assert.equal(todayCounts.complete, false);
  assert.equal(todayCounts.corePct, 0.5);
});

test("unchecking a core block rolls back sealed status and streak", () => {
  const ref = "2026-12-27";
  const state = makeState({
    completions: {
      [shift(ref, -1)]: { c1: true, c2: true },
      [ref]: { c1: true, c2: true },
    },
    celebrations: { [ref]: true, [shift(ref, -1)]: true },
  });
  assert.equal(computeStreak(state, ref), 2);
  assert.equal(completionForDate(state, ref).complete, true);

  // Simulate uncheck of c2 on ref
  delete state.completions[ref].c2;
  assert.equal(completionForDate(state, ref).complete, false);
  assert.equal(computeStreak(state, ref), 1);
  assert.equal(countSealedDays(state), 1);
});

test("weekSplit respects custom settings.buildDays", () => {
  const ref = "2026-12-27"; // Sunday (dow 0)
  // Mark Wed (dow 3) and Thu (dow 4) as custom build days
  const wed = shift(ref, -4);
  const thu = shift(ref, -3);
  const state = makeState({
    buildDays: [3, 4],
    completions: {
      [wed]: { c1: true, c2: true },
      [thu]: { c1: true, c2: true },
    },
  });
  const split = weekSplit(state, ref);
  assert.equal(split.buildPct, 1);
  assert.equal(split.maintainPct, 0);
});

test("computeBetaInsights counts sealedDays from completions, not stale celebrations", () => {
  const ref = "2026-12-27";
  const state = makeState({
    completions: {
      [shift(ref, -1)]: { c1: true, c2: true },
      [ref]: { c1: true }, // partial
    },
    // stale celebration for today even though today isn't complete
    celebrations: { [ref]: true },
    fitnessLog: [
      { id: "w1", date: ref, completedAt: "2026-12-27T12:00:00Z" },
      { id: "w2", date: ref, completedAt: null }, // in-progress shouldn't count
    ],
  });
  const insights = computeBetaInsights(state);
  assert.equal(insights.completedWorkouts, 1);
  assert.equal(insights.sealedDays, 1);
  assert.equal(insights.daysWithChecks, 2);
});
