import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  VALID_DIRECTIONS,
  parseDirection,
  hasDirectionParam,
  initDirection,
  clearDirectionSurfaceOverride,
  shouldAllowAnalyticsForLocation,
  buildDirectionUrl,
  buildSwitcherLinks,
} from "../src/direction.js";
import {
  renderPrototypeSwitcher,
  renderUnknownRouteNotice,
  renderEntrySkeleton,
  buildCueLine,
} from "../src/directions/shared.js";
import * as dirA from "../src/directions/a.js";
import * as dirB from "../src/directions/b.js";
import * as dirC from "../src/directions/c.js";
import { visibleTabs } from "../src/ui/Nav.js";
import { todayKey } from "../src/dates.js";

const directionsCss = fs.readFileSync(
  new URL("../src/directions/directions.css", import.meta.url),
  "utf8"
);

const DIRS = [
  { id: "a", mod: dirA },
  { id: "b", mod: dirB },
  { id: "c", mod: dirC },
];

function makeSampleState() {
  const today = todayKey();
  return {
    preset: "marco",
    challenge: { startDate: today, lengthDays: 30, status: "active" },
    settings: {
      appMode: "full",
      welcomeFocus: "both",
      displayName: "Sample profile",
      theme: "dark",
      buildDays: [0, 1, 2, 3, 4, 5, 6],
      yesterdayCatchUp: true,
    },
    schedule: {
      0: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      1: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      2: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      3: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      4: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      5: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
      6: [
        { id: "b1", time: "7:00 AM", label: "Wake + hydrate", soft: false },
        { id: "b2", time: "9:00 AM", label: "Deep work", soft: false },
      ],
    },
    completions: {
      [today]: { b1: true },
    },
    uberLog: [],
    fitnessLog: [],
    fitnessSettings: { preferredUnit: "lb", equipmentAvailable: ["bodyweight"] },
  };
}

function makeBlankState(overrides = {}) {
  const today = todayKey();
  const base = {
    preset: "blank",
    challenge: { startDate: today, lengthDays: 30, status: "active" },
    settings: {
      appMode: "simple",
      welcomeFocus: "schedule",
      displayName: "Alex",
      theme: "dark",
      buildDays: [1, 2, 3, 4, 5],
      yesterdayCatchUp: true,
    },
    schedule: {
      0: [{ id: "r1", time: "9:00 AM", label: "Rest check-in", soft: false }],
      1: [{ id: "b1", time: "8:00 AM", label: "Morning focus", soft: false }],
      2: [{ id: "b1", time: "8:00 AM", label: "Morning focus", soft: false }],
      3: [{ id: "b1", time: "8:00 AM", label: "Morning focus", soft: false }],
      4: [{ id: "b1", time: "8:00 AM", label: "Morning focus", soft: false }],
      5: [{ id: "b1", time: "8:00 AM", label: "Morning focus", soft: false }],
      6: [{ id: "r1", time: "9:00 AM", label: "Rest check-in", soft: false }],
    },
    completions: {},
    uberLog: [],
    fitnessLog: [],
    fitnessSettings: { preferredUnit: "lb", equipmentAvailable: ["bodyweight"] },
  };
  return {
    ...base,
    ...overrides,
    settings: { ...base.settings, ...(overrides.settings || {}) },
  };
}

function parseTokenBlock(marker) {
  const idx = directionsCss.indexOf(marker);
  assert.ok(idx >= 0, `CSS block found for ${marker}`);
  const start = directionsCss.indexOf("{", idx);
  const end = directionsCss.indexOf("}", start);
  const body = directionsCss.slice(start + 1, end);
  const tokens = {};
  for (const [, k, v] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[k] = v.trim();
  }
  return tokens;
}

function luminance(hex) {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = ch.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("parseDirection allowlist, default null, and initDirection DOM dataset", () => {
  assert.deepEqual(VALID_DIRECTIONS, ["a", "b", "c"]);
  assert.equal(parseDirection("?dir=a"), "a");
  assert.equal(parseDirection("?dir=B"), "b");
  assert.equal(parseDirection("?guest=proto-c&dir=c"), "c");
  assert.equal(parseDirection("?dir=d"), null);
  assert.equal(parseDirection("?dir="), null);
  assert.equal(parseDirection(""), null);
  assert.equal(hasDirectionParam("?dir=x"), true);
  assert.equal(hasDirectionParam("?guest=proto-a"), false);

  const mockDoc = { documentElement: { dataset: {} } };
  initDirection(mockDoc, "a");
  assert.equal(mockDoc.documentElement.dataset.direction, "a");
  assert.equal(mockDoc.documentElement.dataset.directionSurface, undefined);

  initDirection(mockDoc, "c");
  assert.equal(mockDoc.documentElement.dataset.direction, "c");
  assert.equal(mockDoc.documentElement.dataset.directionSurface, "daylight");

  clearDirectionSurfaceOverride(mockDoc);
  assert.equal(mockDoc.documentElement.dataset.directionSurface, undefined);

  initDirection(mockDoc, null);
  assert.equal(mockDoc.documentElement.dataset.direction, undefined);
});

test("shouldAllowAnalyticsForLocation blocks dir param, localhost, and preview hosts", () => {
  assert.equal(
    shouldAllowAnalyticsForLocation({
      protocol: "https:",
      hostname: "locked-in-marco.vercel.app",
      search: "",
    }),
    true
  );
  for (const dir of ["a", "b", "c", "invalid"]) {
    assert.equal(
      shouldAllowAnalyticsForLocation({
        protocol: "https:",
        hostname: "locked-in-marco.vercel.app",
        search: `?dir=${dir}`,
      }),
      false
    );
  }
  assert.equal(
    shouldAllowAnalyticsForLocation({
      protocol: "https:",
      hostname: "locked-in-git-preview-redesign.vercel.app",
      search: "",
    }),
    false
  );
  assert.equal(
    shouldAllowAnalyticsForLocation({
      protocol: "https:",
      hostname: "demo.netlify.app",
      search: "",
    }),
    false
  );
  assert.equal(
    shouldAllowAnalyticsForLocation({
      protocol: "https:",
      hostname: "demo.pages.dev",
      search: "",
    }),
    false
  );
  assert.equal(
    shouldAllowAnalyticsForLocation({
      protocol: "http:",
      hostname: "localhost",
      search: "",
    }),
    false
  );
});

test("buildSwitcherLinks and renderPrototypeSwitcher preserve guest + hash and include fresh slots", () => {
  const loc = { pathname: "/", search: "?guest=beta-02&dir=a", hash: "#proof" };
  assert.equal(buildDirectionUrl(loc, "b"), "/?guest=beta-02&dir=b#proof");
  assert.equal(
    buildDirectionUrl(loc, "c", { guest: "proto-c" }),
    "/?guest=proto-c&dir=c#proof"
  );
  assert.equal(buildDirectionUrl(loc, null), "/?guest=beta-02#proof");

  const links = buildSwitcherLinks(loc);
  assert.deepEqual(
    links.sameData.map((x) => x.href),
    [
      "/?guest=beta-02&dir=a#proof",
      "/?guest=beta-02&dir=b#proof",
      "/?guest=beta-02&dir=c#proof",
    ]
  );
  assert.deepEqual(
    links.isolatedGuests.map((x) => x.href),
    [
      "/?guest=proto-a&dir=a#proof",
      "/?guest=proto-b&dir=b#proof",
      "/?guest=proto-c&dir=c#proof",
    ]
  );

  const html = renderPrototypeSwitcher("a", loc);
  assert.match(html, /Prototype/);
  assert.match(html, /guest=beta-02&amp;dir=b#proof/);
  assert.match(html, /guest=proto-a&amp;dir=a#proof/);
  assert.match(html, /guest=proto-b&amp;dir=b#proof/);
  assert.match(html, /guest=proto-c&amp;dir=c#proof/);
  assert.match(html, /aria-current="true"/);
});

test("sample label appears on sample surfaces and never on blank surfaces for A, B, and C", () => {
  const sample = makeSampleState();
  const blank = makeBlankState();

  for (const { id, mod } of DIRS) {
    assert.match(mod.renderNav("today", sample), /Sample/i, `dir ${id} nav sample`);
    assert.match(mod.renderToday(sample, {}), /Sample/i, `dir ${id} today sample`);
    assert.match(mod.renderProof(sample, {}), /Sample/i, `dir ${id} proof sample`);

    assert.doesNotMatch(mod.renderNav("today", blank), /\bSample\b/i, `dir ${id} nav blank`);
    assert.doesNotMatch(mod.renderToday(blank, {}), /\bSample\b/i, `dir ${id} today blank`);
    assert.doesNotMatch(mod.renderProof(blank, {}), /\bSample\b/i, `dir ${id} proof blank`);
  }
});

test("module gating respects visibleTabs across A, B, and C", () => {
  const schedOnly = makeBlankState({ settings: { appMode: "simple", welcomeFocus: "schedule" } });
  const full = makeBlankState({ settings: { appMode: "full", welcomeFocus: "both" } });

  for (const { id, mod } of DIRS) {
    const schedTabs = visibleTabs(schedOnly).map((t) => t.id);
    const schedNav = mod.renderNav("today", schedOnly);
    assert.equal(schedTabs.includes("freelance"), false);
    assert.doesNotMatch(schedNav, /data-tab="freelance"/, `dir ${id} hides Train/Hustle`);
    assert.doesNotMatch(schedNav, /data-tab="miles"/, `dir ${id} hides Money`);

    const fullNav = mod.renderNav("today", full);
    assert.match(fullNav, /data-tab="freelance"/, `dir ${id} shows Train/Hustle`);
    assert.match(fullNav, /data-tab="miles"/, `dir ${id} shows Money`);
  }
});

test("action contract, research mechanisms, seal overlay, and helpers across A, B, and C", () => {
  assert.equal(
    buildCueLine({ label: "Deep work", time: "9:00 AM" }, { label: "Coffee" }, 1),
    "IF after Coffee (9a) → THEN Deep work"
  );
  assert.match(renderUnknownRouteNotice("#wat"), /data-action="set-tab" data-tab="today"/);
  assert.match(renderEntrySkeleton("a"), /data-dir-skeleton[^>]*aria-busy="true"/);

  const sample = makeSampleState();
  const restState = makeBlankState({
    settings: { buildDays: [] },
  });
  const today = todayKey();

  for (const { id, mod } of DIRS) {
    const entry = mod.renderEntry();
    for (const action of [
      "welcome-demo",
      "welcome-start-setup",
      "welcome-just-start",
      "open-privacy",
    ]) {
      assert.match(entry, new RegExp(`data-action="${action}"`), `dir ${id} entry ${action}`);
    }
    assert.match(entry, /data-dir-skeleton/, `dir ${id} entry skeleton`);
    assert.match(entry, /aria-busy="true"/, `dir ${id} entry aria-busy`);
    assert.match(entry, /IF .*→ THEN/i, `dir ${id} entry cue line`);
    assert.match(entry, /rest/i, `dir ${id} entry rest copy`);

    // Today with missed earlier block (late evening)
    const todayHtml = mod.renderToday(sample, { selectedDate: today }, { nowMins: 23 * 60 });
    assert.match(todayHtml, /data-action="toggle-block"/, `dir ${id} today toggle-block`);
    assert.match(todayHtml, /data-action="select-date"/, `dir ${id} today select-date`);
    assert.match(todayHtml, /data-action="today-mode"/, `dir ${id} today today-mode`);
    assert.match(todayHtml, /aria-live="polite"/, `dir ${id} today aria-live`);
    assert.match(todayHtml, /IF .*→ THEN/, `dir ${id} today cue line`);
    assert.match(todayHtml, /carr/i, `dir ${id} today carry copy`);
    assert.doesNotMatch(todayHtml, /streak broken|you failed/i, `dir ${id} no shame`);

    // Rest day sealing copy
    const restHtml = mod.renderToday(restState, { selectedDate: today }, { nowMins: 7 * 60 });
    assert.match(restHtml, /rest/i, `dir ${id} rest day label`);

    // Celebrate overlay (no confetti burst)
    const celebrate = mod.renderCelebrate(
      { date: today, doneCore: 2, coreCount: 2 },
      sample
    );
    assert.match(celebrate, /data-action="share-progress"/, `dir ${id} celebrate share`);
    assert.match(celebrate, /data-action="dismiss-celebrate"/, `dir ${id} celebrate dismiss`);
    assert.doesNotMatch(celebrate, /class="burst"/, `dir ${id} no confetti burst`);

    // Proof screen (no fake chart svg)
    const proof = mod.renderProof(sample, {});
    assert.match(proof, /data-action="share-progress"/, `dir ${id} proof share`);
    assert.match(proof, /data-action="proof-share-scope"/, `dir ${id} proof scope`);
    assert.doesNotMatch(proof, /<svg[^>]*chart/i, `dir ${id} no fake chart`);
  }
});

test("direction CSS tokens meet WCAG 2.2 AA contrast across A, B, and C", () => {
  const markers = [
    'html[data-direction="a"]',
    'html[data-direction="a"][data-theme="light"]',
    'html[data-direction="a"][data-theme="high"]',
    'html[data-direction="b"]',
    'html[data-direction="b"][data-theme="light"]',
    'html[data-direction="b"][data-theme="high"]',
    'html[data-direction="c"][data-theme="light"]',
    'html[data-direction="c"][data-theme="dark"]',
    'html[data-direction="c"][data-theme="high"]',
  ];

  for (const marker of markers) {
    const t = parseTokenBlock(marker);
    for (const [fg, bg] of [
      ["--text", "--page-bg"],
      ["--text-soft", "--page-bg"],
      ["--mute", "--page-bg"],
      ["--text", "--surface"],
      ["--mute", "--surface"],
      ["--mute", "--surface-2"],
      ["--input-placeholder", "--input-bg"],
      ["--build", "--page-bg"],
      ["--build-ink", "--build"],
      ["--maintain-ink", "--maintain"],
      ["--danger-ink", "--danger"],
    ]) {
      const c = ratio(t[fg], t[bg]);
      assert.ok(c >= 4.5, `${marker} ${fg} on ${bg} = ${c.toFixed(2)} >= 4.5`);
    }
    for (const bg of ["--page-bg", "--surface"]) {
      const c = ratio(t["--focus"], t[bg]);
      assert.ok(c >= 3.0, `${marker} --focus on ${bg} = ${c.toFixed(2)} >= 3.0`);
    }
    if (t["--signal"]) {
      assert.ok(ratio(t["--signal"], t["--page-bg"]) >= 4.5, `${marker} --signal on --page-bg`);
      assert.ok(ratio(t["--signal-ink"], t["--signal"]) >= 4.5, `${marker} --signal-ink on --signal`);
    }
  }
});
