import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseTimeToMinutes, parseTimeRange } from "../src/dates.js";
import { formatTimeShort } from "../src/ui/plan/ScheduleTimeline.js";
import { sortBlocksChronological, findNextCoreBlock, resolveBlocksForDate } from "../src/work.js";
import { visibleTabs, tabLabelFor } from "../src/ui/Nav.js";
import { mergePlaybookFor } from "../src/hustle-playbook.js";

const scheduleSeed = JSON.parse(
  fs.readFileSync(new URL("../content/schedule.seed.json", import.meta.url), "utf8")
);

test("parseTimeToMinutes inherits shared meridiem, handles noon crossing, and rejects untimed text", () => {
  assert.equal(parseTimeToMinutes("8:00 - 9:30 PM"), 1200);
  assert.equal(parseTimeToMinutes("8:00 - 9:00 AM"), 480);
  assert.equal(parseTimeToMinutes("11:00 AM - 1:00 PM"), 660);
  assert.equal(parseTimeToMinutes("11:00 - 1:00 PM"), 660);
  assert.equal(parseTimeToMinutes("9:30 PM - 1:00 AM"), 1290);
  assert.equal(parseTimeToMinutes("12:00 - 1:00 PM"), 720);
  assert.equal(parseTimeToMinutes("8:00 PM"), 1200);
  assert.equal(parseTimeToMinutes("1-2x / month"), null);
  assert.equal(parseTimeToMinutes("Dinner window"), null);
  assert.equal(parseTimeToMinutes("After shift · ~1hr"), null);

  assert.equal(formatTimeShort("8:00 - 9:30 PM"), "8p");
  assert.equal(formatTimeShort("1-2x / month"), "-");

  assert.deepEqual(parseTimeRange("11:00 - 1:00 PM"), {
    start: "11:00",
    end: "13:00",
    freeText: "",
  });
  assert.deepEqual(parseTimeRange("8:00 - 9:30 PM"), {
    start: "20:00",
    end: "21:30",
    freeText: "",
  });
  assert.deepEqual(parseTimeRange("1-2x / month"), {
    start: "",
    end: "",
    freeText: "1-2x / month",
  });
});

test("findNextCoreBlock follows Sunday seed order and never surfaces Evening downtime in the morning", () => {
  const sundayBlocks = scheduleSeed.days["0"];
  const sorted = sortBlocksChronological(sundayBlocks);
  assert.equal(sorted[0].id, "s-wake");
  assert.equal(sorted[1].id, "s-workout");
  assert.equal(sorted[sorted.length - 2].id, "s-free");
  assert.equal(sorted[sorted.length - 1].id, "s-checkin");

  // 7:30 AM (450) and 8:15 AM (495): Morning routine comes first
  const early = findNextCoreBlock(sundayBlocks, {}, 450);
  assert.equal(early.focus?.id, "s-wake");
  const atMorning = findNextCoreBlock(sundayBlocks, {}, 495);
  assert.equal(atMorning.focus?.id, "s-wake");

  // After checking Morning routine, Next is Workout (9:00 AM), never Evening downtime
  const afterMorning = findNextCoreBlock(sundayBlocks, { "s-wake": true }, 495);
  assert.equal(afterMorning.focus?.id, "s-workout");
  assert.equal(afterMorning.mode, "next");
  assert.notEqual(afterMorning.focus?.id, "s-free");
});

test("sortBlocksChronological orders timed blocks chronologically and keeps untimed last", () => {
  const blocks = [
    { id: "late", label: "Dinner", time: "7:00 PM" },
    { id: "untime", label: "Anytime", time: "" },
    { id: "early", label: "Wake", time: "7:00 AM" },
    { id: "mid", label: "Deep work", time: "9:30 AM" },
  ];
  const sorted = sortBlocksChronological(blocks);
  assert.deepEqual(
    sorted.map((b) => b.id),
    ["early", "mid", "late", "untime"]
  );
});

test("findNextCoreBlock advances after check, skips soft blocks, and seals when core done", () => {
  const blocks = [
    { id: "c1", label: "Wake", time: "8:00 AM", soft: false },
    { id: "c2", label: "Deep work", time: "10:00 AM", soft: false },
    { id: "s1", label: "Evening chill", time: "8:00 PM", soft: true },
  ];
  // Early AM (1:30 AM = 90 mins): first incomplete core is Wake
  const first = findNextCoreBlock(blocks, {}, 90);
  assert.equal(first.focus?.id, "c1");
  assert.equal(first.mode, "next");

  // After checking Wake early, Next MUST advance to Deep work (not stick on Wake)
  const second = findNextCoreBlock(blocks, { c1: true }, 90);
  assert.equal(second.focus?.id, "c2");

  // After checking Deep work (soft still open), day is sealed
  const done = findNextCoreBlock(blocks, { c1: true, c2: true }, 90);
  assert.equal(done.focus, null);
  assert.equal(done.mode, "sealed");
});

test("visibleTabs keeps fixed count/labels per mode and resolves Money vs Miles", () => {
  const simpleBlank = { preset: "blank", settings: { appMode: "simple", modulesUnlocked: {} } };
  assert.deepEqual(
    visibleTabs(simpleBlank).map((t) => t.label),
    ["Today", "Train", "Proof", "Profile"]
  );

  const fullBlank = { preset: "blank", settings: { appMode: "full", modulesUnlocked: {} } };
  assert.deepEqual(
    visibleTabs(fullBlank).map((t) => t.label),
    ["Today", "Train", "Money", "Proof", "Profile"]
  );

  const fullMarco = { preset: "marco", settings: { appMode: "full" } };
  assert.deepEqual(
    visibleTabs(fullMarco).map((t) => t.label),
    ["Today", "Train", "Miles", "Proof", "Profile"]
  );

  assert.equal(tabLabelFor("freelance", fullBlank), "Train");
  assert.equal(tabLabelFor("miles", fullBlank), "Money");
  assert.equal(tabLabelFor("miles", fullMarco), "Miles");
});

test("blank profile stays isolated from Marco playbook and shift overrides", () => {
  const blankState = {
    preset: "blank",
    schedule: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
    dateSchedules: {},
    workOverrides: {
      "2026-12-27": { type: "work", start: "9:00 AM", end: "5:00 PM" },
      "2026-12-28": { type: "off" },
    },
    settings: { displayName: "", hustlePlaybook: null },
  };
  const playbook = mergePlaybookFor(blankState);
  assert.equal(playbook.niche, "");
  assert.equal(playbook.positioning, "");
  assert.equal(playbook.weeklyFlow.length, 0);
  assert.equal(playbook.scripts.warmDm, "");
  assert.equal(playbook.proofPrimary.links.portfolio, "");

  const shiftText = JSON.stringify(resolveBlocksForDate(blankState, "2026-12-27")).toLowerCase();
  const offText = JSON.stringify(resolveBlocksForDate(blankState, "2026-12-28")).toLowerCase();
  for (const leaked of ["marco", "tesla", "uber", "model 3", "dog walk"]) {
    assert.equal(shiftText.includes(leaked), false, `shift leaked "${leaked}"`);
    assert.equal(offText.includes(leaked), false, `off day leaked "${leaked}"`);
  }
});
