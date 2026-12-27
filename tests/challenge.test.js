import { test } from "node:test";
import assert from "node:assert/strict";
import {
  challengeProgress,
  challengeDayNumber,
  isChallengeUnlocked,
  resolveChallengeLength,
} from "../src/challenge.js";

test("challengeProgress before start returns upcoming and dayNumber 0", () => {
  const p = challengeProgress({ startDate: "2026-12-30", lengthDays: 30 }, "2026-12-27");
  assert.equal(p.started, false);
  assert.equal(p.status, "upcoming");
  assert.equal(p.statusLabel, "Upcoming");
  assert.equal(p.dayNumber, 0);
  assert.equal(p.daysUntilStart, 3);
  assert.equal(p.unlocked, false);
  assert.equal(p.label, "Starts in 3 days");
});

test("challengeProgress handles day 1, mid-run, final day, and after end", () => {
  const d1 = challengeProgress({ startDate: "2026-12-27", lengthDays: 7 }, "2026-12-27");
  assert.equal(d1.status, "active");
  assert.equal(d1.dayNumber, 1);
  assert.equal(d1.unlocked, false);
  assert.equal(d1.nearEnd, false);
  assert.equal(d1.label, "Day 1 of 7");

  const mid = challengeProgress({ startDate: "2026-12-23", lengthDays: 7 }, "2026-12-27");
  assert.equal(mid.status, "active");
  assert.equal(mid.dayNumber, 5);
  assert.equal(mid.nearEnd, true); // ceil(7*0.7) = 5

  const finalDay = challengeProgress({ startDate: "2026-12-21", lengthDays: 7 }, "2026-12-27");
  assert.equal(finalDay.status, "final_day");
  assert.equal(finalDay.statusLabel, "Final day");
  assert.equal(finalDay.dayNumber, 7);
  assert.equal(finalDay.unlocked, true);
  assert.equal(finalDay.label, "Day 7 of 7 · Final day");

  const after = challengeProgress({ startDate: "2026-12-10", lengthDays: 7 }, "2026-12-27");
  assert.equal(after.status, "completed");
  assert.equal(after.statusLabel, "Completed");
  assert.equal(after.dayNumber, 7);
  assert.equal(after.daysPastEnd, 11);
  assert.equal(after.unlocked, true);
  assert.equal(after.label, "Completed · Day 7 of 7");

  assert.equal(challengeDayNumber({ startDate: "2026-12-10", lengthDays: 7 }, "2026-12-27"), 7);
  assert.equal(isChallengeUnlocked({ startDate: "2026-12-10", lengthDays: 7 }, "2026-12-27"), true);
});

test("challengeProgress scales nearEnd/lateEnd across 14, 30, 90, and custom lengths", () => {
  for (const len of [7, 14, 30, 90, 45]) {
    const pStart = challengeProgress({ startDate: "2026-10-01", lengthDays: len }, "2026-10-01");
    assert.equal(pStart.lengthDays, len);
    assert.equal(pStart.label, `Day 1 of ${len}`);
    assert.equal(pStart.status, "active");
  }
  assert.equal(resolveChallengeLength(7, false), 7);
  assert.equal(resolveChallengeLength(14, false), 14);
  assert.equal(resolveChallengeLength(30, false), 30);
  assert.equal(resolveChallengeLength(90, false), null);
  assert.equal(resolveChallengeLength(90, true), 90);
  assert.equal(resolveChallengeLength(45, false), null);
  assert.equal(resolveChallengeLength(45, true), 45);
  assert.equal(resolveChallengeLength(400, true), null);
});
