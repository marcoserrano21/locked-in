import { test } from "node:test";
import assert from "node:assert/strict";
import { sortBlocksChronological, findNextCoreBlock, resolveBlocksForDate } from "../src/work.js";
import { visibleTabs, tabLabelFor } from "../src/ui/Nav.js";
import { mergePlaybookFor } from "../src/hustle-playbook.js";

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
