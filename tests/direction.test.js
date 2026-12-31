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
const styleCss = fs.readFileSync(
  new URL("../src/style.css", import.meta.url),
  "utf8"
);
const proofJs = fs.readFileSync(
  new URL("../src/ui/Proof.js", import.meta.url),
  "utf8"
);
const voiceJs = fs.readFileSync(
  new URL("../src/copy/voice.js", import.meta.url),
  "utf8"
);
const mainJs = fs.readFileSync(
  new URL("../src/main.js", import.meta.url),
  "utf8"
);
const dirBSource = fs.readFileSync(
  new URL("../src/directions/b.js", import.meta.url),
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

test("hard ban: zero accent borders, stripes, or decorative outlines in directions.css", () => {
  assert.doesNotMatch(directionsCss, /border-left\s*:/i, "no border-left allowed");
  assert.doesNotMatch(directionsCss, /border-right\s*:/i, "no border-right allowed");
  assert.doesNotMatch(directionsCss, /border-inline/i, "no border-inline allowed");
  assert.doesNotMatch(
    directionsCss,
    /border-(top|bottom)\s*:\s*[^;]*var\(--(build|maintain|signal|danger)\)/i,
    "no accent border-top/bottom allowed"
  );
  assert.doesNotMatch(
    directionsCss,
    /border-(top|bottom)\s*:\s*[2-9]\d*px/i,
    "no thick >=2px single-sided border allowed"
  );
  assert.doesNotMatch(
    directionsCss,
    /box-shadow\s*:\s*inset\s+[1-9]/i,
    "no inset stripe box-shadow allowed"
  );
  assert.doesNotMatch(
    directionsCss,
    /outline\s*:\s*[^;]*var\(--(build|maintain|signal|danger)\)/i,
    "no accent outline allowed"
  );
  assert.match(
    directionsCss,
    /box-shadow:\s*inset 0 0 0 2px var\(--focus\)/,
    "neutral inset focus ring must be defined"
  );
  assert.doesNotMatch(
    styleCss,
    /box-shadow:\s*inset\s+([1-9]|0\s+-?[1-9])/i,
    "style.css must have zero inset accent stripe shadows"
  );
  assert.doesNotMatch(styleCss, /border-left\s*:/i, "style.css no border-left");
  assert.doesNotMatch(styleCss, /border-right\s*:/i, "style.css no border-right");
  assert.doesNotMatch(styleCss, /border-inline/i, "style.css no border-inline");
  for (const [name, css] of [
    ["directions.css", directionsCss],
    ["style.css", styleCss],
  ]) {
    assert.doesNotMatch(
      css,
      /(?:border(?:-[a-z]+)?(?:-color)?|outline)\s*:[^;]*(?:var\(--(?:build|maintain|accent|signal|danger|soft|wc-)|orange|amber)/i,
      `${name} has zero accent-colored borders or outlines`
    );
  }
  assert.doesNotMatch(mainJs, /carried still open|missed still open/i);
  assert.match(mainJs, /Checked \$\{checkedLabel\}\. Next carried: \$\{nextFocus\.label\}/);
  assert.match(mainJs, /carried from earlier/);
  assert.doesNotMatch(proofJs, /before the week escapes/i, "Proof.js no shame copy");
  assert.doesNotMatch(proofJs, /soft stop before the hard cap/i, "Proof.js no soft-stop jargon");
  assert.doesNotMatch(proofJs, /<span>Maintain<\/span>/i, "Proof.js uses Rest not Maintain");
  assert.doesNotMatch(voiceJs, /Soft targets don't count toward streak\./i, "voice.js uses Optional not Soft targets");
});

test("hard ban: Direction B contains zero telemetry cosplay words", () => {
  const sample = makeSampleState();
  const today = todayKey();
  const combined = [
    dirBSource,
    dirB.renderEntry({}, sample, { pathname: "/", search: "?dir=b", hash: "" }),
    dirB.renderNav("today", sample),
    dirB.renderToday(sample, { selectedDate: today }, { nowMins: 23 * 60 }),
    dirB.renderProof(sample, {}),
    dirB.renderCelebrate({ date: today, doneCore: 2, coreCount: 2 }, sample),
  ].join("\n");

  for (const banned of [
    /UNIT\s*\/\//i,
    /\bMOD\s*00\b/i,
    /%\s*CORE\b/i,
    /READOUT\s*\/\//i,
    /STATUS\s*\/\//i,
    /\bTELEMETRY\b/i,
    /\bSTANDBY\b/i,
  ]) {
    assert.doesNotMatch(combined, banned, `Direction B must not contain ${banned}`);
  }
});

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

test("buildSwitcherLinks and renderPrototypeSwitcher preserve guest + hash and use plain labels", () => {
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
  assert.match(html, /Start fresh/);
  assert.match(html, /Fresh A/);
  assert.doesNotMatch(html, /· proto-a/);
  assert.match(html, /Production UI/);
  assert.match(html, /aria-current="true"/);
});

test("sample label appears once per sample screen body and never in nav or on blank surfaces for A, B, and C", () => {
  const sample = makeSampleState();
  const blank = makeBlankState();

  for (const { id, mod } of DIRS) {
    assert.doesNotMatch(mod.renderNav("today", sample), /\bSample\b/i, `dir ${id} nav must not repeat sample`);
    const todayText = mod.renderToday(sample, {}).replace(/<[^>]+>/g, " ");
    const proofText = mod.renderProof(sample, {}).replace(/<[^>]+>/g, " ");
    assert.equal(
      (todayText.match(/\bSample\b/gi) || []).length,
      1,
      `dir ${id} Today visible text should carry exactly one Sample label`
    );
    assert.equal(
      (proofText.match(/\bSample\b/gi) || []).length,
      1,
      `dir ${id} Proof visible text should carry exactly one Sample label`
    );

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

test("action contract, seal cue, trigger-only cue line, hero art, and structural anti-sameness", () => {
  // Cue line never repeats the block title verbatim
  const cue = buildCueLine({ label: "Deep work", time: "9:00 AM" }, { label: "Coffee" });
  assert.equal(cue, "IF after Coffee · 9a");
  assert.doesNotMatch(cue, /Deep work/);
  assert.equal(buildCueLine({ label: "Morning routine", time: "7:30 AM" }, null), "At 7:30a");
  assert.equal(buildCueLine({ label: "Open task", time: "" }, null), "Anytime");

  assert.match(renderUnknownRouteNotice("#wat"), /No view at #wat/);
  assert.match(renderUnknownRouteNotice("#wat"), /Stay on Today/);
  assert.match(renderEntrySkeleton("a"), /data-dir-skeleton[^>]*aria-busy="true"/);

  const sample = makeSampleState(); // 1 of 2 core done => next tap seals the day
  const today = todayKey();
  const restState = makeBlankState({ settings: { buildDays: [] } });
  const sealedState = makeBlankState({
    completions: { [today]: { b1: true, r1: true } },
    settings: { buildDays: [] },
  });

  for (const { id, mod } of DIRS) {
    const entry = mod.renderEntry({}, sample, { pathname: "/", search: `?dir=${id}`, hash: "" });
    for (const action of [
      "welcome-demo",
      "welcome-start-setup",
      "welcome-just-start",
      "open-privacy",
    ]) {
      assert.match(entry, new RegExp(`data-action="${action}"`), `dir ${id} entry ${action}`);
    }
    assert.match(entry, /Set up my track/, `dir ${id} entry setup CTA`);
    assert.match(entry, /Start with starter blocks/, `dir ${id} entry starter CTA`);
    assert.match(entry, /dir-compare-strip/, `dir ${id} entry compare cards`);
    assert.doesNotMatch(entry, /<svg\b/, `dir ${id} entry has no shape-illustration SVG`);
    assert.doesNotMatch(
      entry,
      /dir-a-hero-art|dir-b-hero-art|dir-c-daylight-study/,
      `dir ${id} entry removes legacy shape-art hero`
    );
    const expectedHeroClass =
      id === "a" ? /dir-a-hero-folio/ : id === "b" ? /dir-b-hero-strip/ : /dir-c-hero-plate/;
    assert.match(entry, expectedHeroClass, `dir ${id} entry uses typographic hero`);
    assert.match(entry, /data-dir-skeleton/, `dir ${id} entry skeleton`);
    assert.match(entry, /aria-busy="true"/, `dir ${id} entry aria-busy`);

    // Last core block button explicitly says seal day + count + reopen helper + morph hook
    const lastCoreHtml = mod.renderToday(sample, { selectedDate: today }, { nowMins: 23 * 60 });
    assert.match(lastCoreHtml, /data-morph-check/, `dir ${id} morph hook`);
    assert.match(lastCoreHtml, /data-will-seal="true"/, `dir ${id} will-seal flag`);
    assert.match(lastCoreHtml, /Check \+ seal day · 2\/2/i, `dir ${id} seal cue label with count`);
    assert.match(lastCoreHtml, /Uncheck anytime to reopen/i, `dir ${id} reopen helper`);
    assert.match(lastCoreHtml, /aria-live="polite"/, `dir ${id} aria-live`);
    assert.match(lastCoreHtml, /carried/i, `dir ${id} carry copy`);
    assert.doesNotMatch(lastCoreHtml, /streak broken|you failed/i, `dir ${id} no shame`);

    // Rest day open shows remaining count to seal
    const restHtml = mod.renderToday(restState, { selectedDate: today }, { nowMins: 7 * 60 });
    assert.match(restHtml, /Rest day · 1 to seal/i, `dir ${id} rest remaining`);

    // Sealed day card includes reopen note
    const sealedHtml = mod.renderToday(sealedState, { selectedDate: today }, { nowMins: 12 * 60 });
    assert.match(sealedHtml, /Uncheck a core block to reopen/i, `dir ${id} sealed reopen note`);

    // Celebrate overlay (flat, no confetti, reopen guidance, Done outcome)
    const celebrate = mod.renderCelebrate({ date: today, doneCore: 2, coreCount: 2 }, sample);
    assert.match(celebrate, /data-action="share-progress"/, `dir ${id} celebrate share`);
    assert.match(celebrate, /data-action="dismiss-celebrate"/, `dir ${id} celebrate dismiss`);
    assert.match(celebrate, /Uncheck a core block to reopen/i, `dir ${id} celebrate reopen`);
    assert.match(celebrate, />\s*DONE\s*<\/button>|>\s*Done\s*<\/button>/i, `dir ${id} celebrate Done`);
    assert.doesNotMatch(celebrate, /class="burst"/, `dir ${id} no confetti`);
  }

  // Distinct structural skeletons across A, B, and C + ruled-index-only Proof + no repeats
  const aNav = dirA.renderNav("today", sample);
  const aToday = dirA.renderToday(sample, { selectedDate: today });
  const aProof = dirA.renderProof(sample, {});
  assert.match(aToday, /dir-a-masthead/);
  assert.match(aToday, /dir-a-edition-num/);
  assert.doesNotMatch(aToday, /dir-a-meta-bar/);
  assert.match(aToday, /dir-a-edition-feature/);
  assert.match(aToday, /dir-a-work-index/);
  assert.match(aProof, /dir-a-ledger/);
  assert.match(aProof, /dir-a-summary-index/);
  assert.doesNotMatch(aProof, /dir-a-summary-line|proof-bento|proof-tile/);
  assert.ok(
    ((`${aNav} ${aToday}`).replace(/<[^>]+>/g, " ").match(/Dawn Board/gi) || []).length <= 1,
    "A nav + Today repeats Dawn Board at most once"
  );
  const desktopAsideBlock = mainJs.slice(
    mainJs.indexOf("function renderDesktopAside"),
    mainJs.indexOf("function syncHashForCurrentTab")
  );
  assert.doesNotMatch(desktopAsideBlock, /Dawn Board/, "renderDesktopAside must not repeat Dawn Board");

  const bToday = dirB.renderToday(sample, { selectedDate: today });
  const bProof = dirB.renderProof(sample, {});
  assert.match(bToday, /dir-b-chassis/);
  assert.match(bToday, /dir-b-deck/);
  assert.match(bToday, /dir-b-keypad/);
  assert.match(bToday, /dir-b-keycap-active/);
  assert.match(bToday, /dir-b-keycap\b/);
  assert.doesNotMatch(bToday, /01 · NEXT BLOCK/);
  assert.doesNotMatch(bToday, /02 · ALL BLOCKS/);
  assert.doesNotMatch(bToday, />TODAY</);
  assert.match(bToday, /dir-b-seq-list/);
  assert.match(bProof, /dir-b-table/);
  assert.match(bProof, /dir-b-summary-index/);
  assert.doesNotMatch(bProof, />PROOF</);
  assert.doesNotMatch(bProof, /dir-b-proof-top|dir-b-meter-rail|proof-bento|proof-tile/);

  const cNav = dirC.renderNav("today", sample);
  const cToday = dirC.renderToday(sample, { selectedDate: today });
  const cProof = dirC.renderProof(sample, {});
  assert.match(cToday, /dir-c-spread/);
  assert.match(cToday, /dir-c-issue-num/);
  assert.match(cToday, /dir-c-contents/);
  assert.match(cToday, /dir-c-contents-num/);
  assert.doesNotMatch(cToday, /dir-c-daylight-strip/);
  assert.doesNotMatch(cToday, /dir-c-daylight-study/);
  assert.doesNotMatch(cToday, /c-wall-compact/);
  assert.doesNotMatch(cToday.replace(/<[^>]+>/g, " "), /Day\s+\d+\s+of\s+\d+/i);
  assert.ok(
    ((`${cNav} ${cToday}`).replace(/<[^>]+>/g, " ").match(/Training camp/gi) || []).length <= 1,
    "C nav + Today repeats Training camp at most once"
  );
  assert.match(cProof, /dir-c-archive-list/);
  assert.match(cProof, /dir-c-summary-index/);
  assert.doesNotMatch(cProof, /dir-c-wall-tile|dir-c-hero-count|proof-bento|proof-tile/);

  // Open day with >1 core left shows count + next-state helper on Check button and only ONE header seal count
  const multiOpen = makeSampleState();
  multiOpen.completions = {};
  for (const { id, mod } of DIRS) {
    const html = mod.renderToday(multiOpen, { selectedDate: today }, { nowMins: 7 * 60 });
    assert.match(html, /2 to seal/i, `dir ${id} shows remaining count once`);
    assert.doesNotMatch(html, /left to seal today/i, `dir ${id} drops duplicate helper count`);
    assert.match(html, /Check · 1\/2/i, `dir ${id} non-last Check includes count`);
    assert.match(html, /Next up: Deep work \(1 more to seal\)\./, `dir ${id} non-last Check helper names next state`);
  }
});

test("direction CSS tokens meet WCAG 2.2 AA contrast (incl. B mono) and A body is non-condensed", () => {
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
      ["--mute", "--control-bg"],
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

  // Direction A body/buttons/focus title must use Plus Jakarta Sans (--dir-font-body), not Oswald
  for (const sel of [".dir-a-cta-main", ".dir-a-focus-title", ".dir-a-check-btn", ".dir-a-row-title"]) {
    const idx = directionsCss.indexOf(`\n${sel} {`);
    assert.ok(idx >= 0, `${sel} rule exists`);
    const block = directionsCss.slice(idx, directionsCss.indexOf("}", idx));
    assert.match(block, /font-family:\s*var\(--dir-font-body\)/, `${sel} uses non-condensed body font`);
  }
});
