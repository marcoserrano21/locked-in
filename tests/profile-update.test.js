import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => {
    memStorage.set(k, String(v));
  },
  removeItem: (k) => {
    memStorage.delete(k);
  },
  clear: () => {
    memStorage.clear();
  },
};

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const stripHtml = (html) =>
  String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const store = await import("../src/store.js");
const { EQUIPMENT_OPTIONS } = await import("../src/fitness.js");
const {
  renderProfile,
  renderProfileEditorModal,
  renderDeleteProfileModal,
  renderImportPreviewModal,
  renderResetConfirmModal,
  renderRestartOnboardingModal,
} = await import("../src/ui/Profile.js");

function makeSampleState(overrides = {}) {
  const base = store.defaultProfileData();
  return {
    ...base,
    id: "p-sample",
    preset: "marco",
    createdAt: "2026-12-01T12:00:00.000Z",
    day30Questions: ["What worked?", "What needs work?"],
    settings: {
      ...base.settings,
      displayName: "Jordan",
      bio: "Focused on steady daily reps.",
      portfolioUrl: "https://example.com",
      linkedinUrl: "https://linkedin.com/in/example",
      buildDays: [1, 3, 5],
      ...(overrides.settings || {}),
    },
    fitnessSettings: {
      ...base.fitnessSettings,
      preferredUnit: "kg",
      experienceLevel: "intermediate",
      equipmentAvailable: EQUIPMENT_OPTIONS.map((o) => o.id),
      ...(overrides.fitnessSettings || {}),
    },
    challenge: {
      ...base.challenge,
      startDate: "2026-12-10",
      lengthDays: 30,
      status: "active",
      ...(overrides.challenge || {}),
    },
    ...Object.fromEntries(
      Object.entries(overrides).filter(([k]) => !["settings", "fitnessSettings", "challenge"].includes(k))
    ),
  };
}

test("Profile structure: 9 ordered sections, no duplicate Profile H1, no <details>, no .panel", () => {
  const state = makeSampleState();
  const html = renderProfile(state, {}, [
    { id: "p-sample", preset: "blank", displayName: "Jordan", active: true },
  ]);

  assert.match(html, /<p class="eyebrow">You<\/p>/);
  assert.match(html, /<h1 class="display">Jordan<\/h1>/);
  assert.doesNotMatch(html, /<h1[^>]*>Profile<\/h1>/);
  assert.match(html, /<p class="profile-status">Day \d+ of 30 · /);
  assert.match(html, /<p class="profile-bio">Focused on steady daily reps\.<\/p>/);

  const h2s = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(h2s, [
    "Appearance",
    "Training",
    "Schedule",
    "Challenge",
    "Identity",
    "Tracks",
    "Privacy &amp; data",
    "Danger",
  ]);
  assert.doesNotMatch(html, /<h[3-6]\b/);
  assert.doesNotMatch(html, /<details\b/i);
  assert.doesNotMatch(html, /class="[^"]*\bpanel(?:-quiet)?\b/);

  const fallbackHtml = renderProfile(makeSampleState({ settings: { displayName: "" } }), {}, []);
  assert.match(fallbackHtml, /<h1 class="display">My track<\/h1>/);
});

test("Profile removes beta guest links/insights and bans Hustle/Miles words", () => {
  const bannedText = /\b(hustle|miles)\b/i;
  const states = [
    ["blank", makeSampleState({ preset: "blank", settings: { displayName: "Alex", premiumUnlocked: false } })],
    ["sample", makeSampleState({ preset: "marco", settings: { displayName: "Sample profile", premiumUnlocked: true } })],
  ];

  for (const [label, s] of states) {
    const html = renderProfile(s, { profileDay30Open: true }, [
      { id: s.id, preset: s.preset, displayName: s.settings.displayName, active: true },
    ]);
    assert.doesNotMatch(stripHtml(html), bannedText, `${label} leaked Hustle/Miles`);
    assert.doesNotMatch(html, /copy-guest-link|copy-all-beta-links|beta-link-row|beta-insights|Local insights/i);
    assert.doesNotMatch(html, /Guest session:/);
  }

  // Guest note appears only when an active guest query param is present
  const prevWindow = globalThis.window;
  try {
    globalThis.window = { location: { search: "?guest=alpha" } };
    const guestHtml = renderProfile(makeSampleState({ preset: "blank" }), {}, []);
    assert.match(guestHtml, /Guest session: <strong>alpha<\/strong> · isolated on this device\./);
    assert.doesNotMatch(guestHtml, /copy-guest-link|Local insights/i);
  } finally {
    globalThis.window = prevWindow;
  }
});

test("Profile Appearance and Training controls reflect settings and daylightOverride", () => {
  const s = makeSampleState({
    settings: { theme: "dark", textSize: "large" },
    fitnessSettings: {
      preferredUnit: "kg",
      experienceLevel: "advanced",
      equipmentAvailable: EQUIPMENT_OPTIONS.map((o) => o.id),
    },
  });
  const html = renderProfile(s, {}, []);

  // Theme & text size
  assert.match(html, /data-action="set-theme" data-theme-value="dark" aria-pressed="true"/);
  assert.doesNotMatch(html, /data-action="set-theme" data-theme=/);
  assert.match(html, /data-action="set-text-size" data-size="large" aria-pressed="true"/);

  // daylightOverride forces light theme selected
  const prevDoc = globalThis.document;
  try {
    globalThis.document = { documentElement: { dataset: { directionSurface: "daylight" } } };
    const dlHtml = renderProfile(s, {}, []);
    assert.match(dlHtml, /data-action="set-theme" data-theme-value="light" aria-pressed="true"/);
    assert.match(dlHtml, /data-action="set-theme" data-theme-value="dark" aria-pressed="false"/);
  } finally {
    globalThis.document = prevDoc;
  }

  // Units, level, equipment full gym, Train tab toggle
  assert.match(html, /data-action="set-fitness-unit" data-unit="kg" aria-pressed="true"/);
  assert.match(html, /data-action="set-fitness-unit" data-unit="lb" aria-pressed="false"/);
  assert.match(html, /data-action="set-fitness-level" data-level="advanced" aria-pressed="true"/);
  assert.match(html, /Full gym · 15 selected/);
  assert.match(html, /data-action="open-fitness-prefs"[^>]*>Edit equipment<\/button>/);
  assert.match(html, /data-action="toggle-surface" data-surface="fitness"/);

  // Bodyweight only summary
  const bwHtml = renderProfile(
    makeSampleState({ fitnessSettings: { equipmentAvailable: ["bodyweight"] } }),
    {},
    []
  );
  assert.match(bwHtml, /Bodyweight only/);

  // 5 items summary -> first 3 + "+2 more"
  const partialHtml = renderProfile(
    makeSampleState({
      fitnessSettings: {
        equipmentAvailable: ["barbell", "dumbbell", "cable", "bench", "band"],
      },
    }),
    {},
    []
  );
  assert.match(partialHtml, /Barbell, Dumbbell, Cable \+2 more/);
});

test("Profile Schedule: 7 build day chips, sole-day guard, catch-up, and block reminders", () => {
  const multiHtml = renderProfile(
    makeSampleState({ settings: { buildDays: [1, 3, 5], yesterdayCatchUp: true, blockReminders: false } }),
    {},
    []
  );
  const chipMatches = [...multiHtml.matchAll(/data-action="toggle-build-day" data-day="(\d)" aria-pressed="(true|false)"/g)];
  assert.equal(chipMatches.length, 7);
  for (const [, dayStr, pressed] of chipMatches) {
    assert.equal(pressed, [1, 3, 5].includes(Number(dayStr)) ? "true" : "false");
  }
  assert.doesNotMatch(multiHtml, /data-action="toggle-build-day"[^>]*disabled/);
  assert.match(multiHtml, /3 build days · Mon, Wed, Fri/);
  assert.match(multiHtml, /id="build-days-hint"[^>]*>Other days are maintain days\.</);
  assert.match(multiHtml, /data-action="toggle-catchup" checked/);
  assert.match(multiHtml, /data-action="toggle-block-reminders"/);

  // Sole build day is disabled with hint
  const soleHtml = renderProfile(makeSampleState({ settings: { buildDays: [2] } }), {}, []);
  assert.match(soleHtml, /data-action="toggle-build-day" data-day="2" aria-pressed="true"[^>]*disabled/);
  assert.match(soleHtml, /Keep at least one build day\. Other days are maintain days\./);

  // main.js handles toggle-build-day with sole-day guard
  const mainJs = read("src/main.js");
  assert.match(mainJs, /if \(action === "toggle-build-day"\)/);
  assert.match(mainJs, /Keep at least one build day\./);
});

test("Profile Challenge: directly visible length segments, beta toggle, custom length, and day review", () => {
  const lockedHtml = renderProfile(
    makeSampleState({ settings: { premiumUnlocked: false }, challenge: { lengthDays: 30, startDate: "2026-12-10", status: "active" } }),
    { profileDay30Open: false },
    []
  );
  assert.match(lockedHtml, /Day \d+\/30/);
  assert.match(lockedHtml, /Status: .* · Started /);
  assert.match(lockedHtml, /data-action="set-challenge-length" data-days="7" aria-pressed="false"/);
  assert.match(lockedHtml, /data-action="set-challenge-length" data-days="14" aria-pressed="false"/);
  assert.match(lockedHtml, /data-action="set-challenge-length" data-days="30" aria-pressed="true"/);
  assert.match(lockedHtml, /challenge-length-locked[^>]*>90 Days · Beta<\/button>/);
  assert.doesNotMatch(lockedHtml, /data-action="set-custom-challenge-length"/);
  assert.match(lockedHtml, /data-action="toggle-premium-beta"/);
  assert.match(lockedHtml, /Unlocks 90-day and custom lengths\. Not a purchase\./);
  assert.match(lockedHtml, /data-action="toggle-profile-day30" aria-expanded="false"/);

  const openHtml = renderProfile(
    makeSampleState({ settings: { premiumUnlocked: true }, challenge: { lengthDays: 90, startDate: "2026-12-10", status: "active" } }),
    { profileDay30Open: true },
    []
  );
  assert.match(openHtml, /data-action="set-challenge-length" data-days="90" aria-pressed="true"/);
  assert.match(openHtml, /data-action="set-custom-challenge-length"/);
  assert.match(openHtml, /data-action="toggle-profile-day30" aria-expanded="true"/);
  assert.match(openHtml, /data-action="day30-add"/);
});

test("Profile Identity, Tracks, Privacy & data, and Danger sections render expected controls", () => {
  const emptyNameHtml = renderProfile(
    makeSampleState({ settings: { displayName: "", bio: "Short bio", portfolioUrl: "https://a.test", linkedinUrl: "https://b.test" } }),
    {},
    [{ id: "p1", preset: "blank", displayName: "Only track", active: true }]
  );

  // Identity directly visible with counters, URLs, reserved hint, disabled submit
  assert.match(emptyNameHtml, /data-action="profile-identity"/);
  assert.match(emptyNameHtml, /data-counter-for="display-name">0\/24</);
  assert.match(emptyNameHtml, /data-counter-for="bio">9\/140</);
  assert.match(emptyNameHtml, /id="portfolio"[^>]*value="https:\/\/a\.test"/);
  assert.match(emptyNameHtml, /id="linkedin"[^>]*value="https:\/\/b\.test"/);
  assert.match(emptyNameHtml, /profile-hint-slot[\s\S]*data-missing-hint/);
  assert.match(emptyNameHtml, /<button[^>]*type="submit"[^>]*disabled>Save identity<\/button>/);

  // Tracks single row list, sole profile disabled reason, add buttons
  assert.equal((emptyNameHtml.match(/class="profile-track-row"/g) || []).length, 1);
  assert.match(emptyNameHtml, /profile-track-chip is-active[^>]*aria-current="true"/);
  assert.match(emptyNameHtml, /data-action="edit-profile" data-id="p1"/);
  assert.match(emptyNameHtml, /data-action="delete-profile" data-id="p1"[^>]*disabled[^>]*aria-describedby="sole-profile-delete-reason"/);
  assert.match(emptyNameHtml, /id="sole-profile-delete-reason"/);
  assert.match(emptyNameHtml, /data-action="create-profile" data-kind="blank">Add track<\/button>/);
  assert.match(emptyNameHtml, /data-action="create-profile" data-kind="marco">Add sample profile<\/button>/);

  // At MAX_PROFILES cap
  const cappedProfiles = Array.from({ length: store.MAX_PROFILES }, (_, i) => ({
    id: `p${i}`,
    preset: "blank",
    displayName: `Track ${i + 1}`,
    active: i === 0,
  }));
  const cappedHtml = renderProfile(makeSampleState(), {}, cappedProfiles);
  assert.match(cappedHtml, new RegExp(`${store.MAX_PROFILES}/${store.MAX_PROFILES}`));
  assert.doesNotMatch(cappedHtml, /data-action="create-profile"/);

  // Privacy & data + Danger
  assert.match(emptyNameHtml, /data-action="open-privacy"/);
  assert.match(emptyNameHtml, /data-action="export-backup"/);
  assert.match(emptyNameHtml, /data-action="import-backup"/);
  assert.match(emptyNameHtml, /data-action="reset-seed"/);
  assert.match(emptyNameHtml, /data-action="open-restart-onboarding"/);
  assert.match(emptyNameHtml, /data-action="open-reset"/);
});

test("Profile modals retain pinned modal-footer with Cancel button and Profile CSS exists", () => {
  const s = makeSampleState();
  const modals = [
    renderProfileEditorModal({ editingProfile: { id: "p1", displayName: "Jordan" } }, [{ id: "p1", preset: "blank", displayName: "Jordan", active: true }]),
    renderDeleteProfileModal({ deletingProfile: { id: "p1", displayName: "Jordan" } }),
    renderImportPreviewModal({ pendingImport: { version: 4, profileCount: 1, profileNames: ["Jordan"], completionDays: 2, workouts: 1 } }, []),
    renderResetConfirmModal(s),
    renderRestartOnboardingModal(s),
  ];

  for (const html of modals) {
    assert.match(html, /class="modal-footer"/);
    assert.match(html, /data-action="close-modal">Cancel<\/button>/);
  }

  const css = read("src/style.css");
  for (const sel of [
    ".profile-screen",
    ".profile-section",
    ".profile-toggle-row",
    ".profile-days",
    ".profile-track-row",
    ".profile-hint-slot",
    "@media (max-width: 360px)",
  ]) {
    assert.ok(css.includes(sel), `missing CSS rule/selector ${sel}`);
  }
});
