import { challengeProgress } from "../challenge.js";
import { formatDisplayDate } from "../dates.js";
import {
  BACKUP_STALE_DAYS,
  daysSinceBackup,
  isBackupNagEligible,
  formatBackupDate,
} from "../backup.js";
import { MAX_PROFILES } from "../store.js";
import { getActiveGuestId } from "../beta.js";
import { DAY_NAMES, DAY_NAMES_FULL, defaultBuildDays } from "../schedule.js";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  defaultFitnessSettings,
  normalizeExperienceLevel,
} from "../fitness.js";
import { escapeHtml, icon } from "./dom.js";
import { renderFlash } from "./Install.js";
import { renderDay30Editor } from "./Day30Editor.js";
import { copy } from "../copy/voice.js";
import { visibleTabs } from "./Nav.js";
import { surfaceModules } from "../modules.js";

export function profileAppModeCopy(state) {
  const tabs = visibleTabs(state);
  const names = tabs.map((t) => t.label).join(", ");
  return `${tabs.length} tabs (${names}).`;
}

const THEMES = [
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "high", label: "High" },
];

function normalizeBuildDays(raw) {
  if (Array.isArray(raw) && raw.length > 0) {
    const cleaned = [
      ...new Set(raw.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
    ].sort((a, b) => a - b);
    if (cleaned.length > 0) return cleaned;
  }
  return defaultBuildDays();
}

function formatEquipmentSummary(equipmentAvailable) {
  const raw = Array.isArray(equipmentAvailable)
    ? equipmentAvailable
    : defaultFitnessSettings().equipmentAvailable;
  const set = new Set(raw);
  const selected = EQUIPMENT_OPTIONS.filter((opt) => set.has(opt.id));
  const count = selected.length;
  if (count === 0) return "None selected";
  if (count >= EQUIPMENT_OPTIONS.length) return `Full gym · ${count} selected`;
  if (count === 1 && selected[0].id === "bodyweight") return "Bodyweight only";
  const head = selected
    .slice(0, 3)
    .map((opt) => opt.label)
    .join(", ");
  return count > 3 ? `${head} +${count - 3} more` : head;
}

export function renderProfile(state, ui = {}, profiles = []) {
  const s = state.settings || {};
  // Daylight Camp first paint overrides a stored dark default to light;
  // the segment must show the theme actually on screen.
  const daylightOverride =
    typeof document !== "undefined" &&
    document.documentElement?.dataset?.directionSurface === "daylight";
  const theme = daylightOverride ? "light" : s.theme || "light";
  const prog = challengeProgress(state.challenge);
  const dayNum = prog.dayNumber;
  const length = state.challenge?.lengthDays || s.challengeLength || 30;
  const start = state.challenge?.startDate;
  const statusLabel = prog.statusLabel;
  const stale = isBackupNagEligible(state);
  const since = daysSinceBackup(s.lastBackupAt);
  const lastLabel = formatBackupDate(s.lastBackupAt);
  const lengthChoice = Number(state.challenge?.lengthDays || s.challengeLength || length || 30);
  const surfaces = surfaceModules(state);
  const fitness = { ...defaultFitnessSettings(), ...(state.fitnessSettings || {}) };
  const fitnessUnit = fitness.preferredUnit === "kg" ? "kg" : "lb";
  const fitnessLevel = normalizeExperienceLevel(fitness.experienceLevel);
  const equipmentSummary = formatEquipmentSummary(fitness.equipmentAvailable);
  const buildDays = normalizeBuildDays(s.buildDays);
  const soleBuildDay = buildDays.length === 1;
  const premium = Boolean(s.premiumUnlocked);
  const isCustomLength = ![7, 14, 30, 90].includes(lengthChoice);
  const canDelete = profiles.length > 1;
  const atProfileCap = profiles.length >= MAX_PROFILES;
  const day30Open = Boolean(ui.profileDay30Open);
  const rawDisplayName = String(s.displayName || "").trim();
  const displayName = rawDisplayName || "My track";
  const bio = s.bio || "Build the day. Keep the streak.";
  const guestId = getActiveGuestId();

  const trackRows = profiles
    .map(
      (p) => `
      <div class="profile-track-row">
        <button type="button" class="profile-track-chip ${p.active ? "is-active" : ""} profile-track-switch" data-action="switch-profile" data-id="${escapeHtml(p.id)}" ${p.active ? 'aria-current="true"' : ""}>
          <span class="truncate">${escapeHtml(p.displayName)}</span>${p.preset === "marco" ? `<span class="profile-track-meta">· sample</span>` : ""}
        </button>
        <div class="profile-track-actions">
          <button type="button" class="icon-btn" data-action="edit-profile" data-id="${escapeHtml(p.id)}" aria-label="Edit ${escapeHtml(p.displayName)}">${icon("edit", "h-4 w-4")}</button>
          <button type="button" class="icon-btn" data-action="delete-profile" data-id="${escapeHtml(p.id)}" aria-label="Remove ${escapeHtml(p.displayName)}" ${canDelete ? "" : 'disabled aria-describedby="sole-profile-delete-reason" title="At least one profile is required. Add another track before removing this one."'}>${icon("trash", "h-4 w-4")}</button>
        </div>
      </div>`
    )
    .join("");

  return `
    <section class="screen profile-screen">
      <header class="page-header profile-leader">
        <p class="eyebrow">You</p>
        <h1 class="display">${escapeHtml(displayName)}</h1>
        <p class="profile-status">Day ${dayNum} of ${length} · ${escapeHtml(statusLabel)}</p>
        <p class="profile-bio">${escapeHtml(bio)}</p>
      </header>

      ${renderFlash(ui.flash)}

      <section class="profile-section profile-section-first" aria-labelledby="profile-heading-appearance">
        <h2 id="profile-heading-appearance" class="profile-section-title">Appearance</h2>

        <div class="profile-field">
          <p class="profile-field-label" id="theme-label">Theme</p>
          <div class="segment" role="group" aria-labelledby="theme-label">
            ${THEMES.map(
              (t) =>
                `<button type="button" class="segment-btn ${theme === t.id ? "is-active accent" : ""}" data-action="set-theme" data-theme-value="${t.id}" aria-pressed="${theme === t.id}" aria-label="${t.id === "high" ? "High contrast theme" : `${t.label} theme`}">${t.label}</button>`
            ).join("")}
          </div>
          <p class="help-text">Changes colors and contrast across every screen.</p>
        </div>

        <div class="profile-field">
          <p class="profile-field-label" id="text-size-label">Text size</p>
          <div class="segment" role="group" aria-labelledby="text-size-label">
            ${["default", "medium", "large"]
              .map((size) => {
                const active = (s.textSize || "default") === size;
                const label = size === "default" ? "Default" : size === "medium" ? "Medium" : "Large";
                return `<button type="button" class="segment-btn ${active ? "is-active accent" : ""}" data-action="set-text-size" data-size="${size}" aria-pressed="${active}">${label}</button>`;
              })
              .join("")}
          </div>
          <p class="help-text">Scales reading and control text across the app.</p>
        </div>
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-training">
        <h2 id="profile-heading-training" class="profile-section-title">Training</h2>

        <div class="profile-field">
          <p class="profile-field-label" id="fitness-unit-label">Weight units</p>
          <div class="segment" role="group" aria-labelledby="fitness-unit-label">
            ${["lb", "kg"]
              .map(
                (u) =>
                  `<button type="button" class="segment-btn ${fitnessUnit === u ? "is-active accent" : ""}" data-action="set-fitness-unit" data-unit="${u}" aria-pressed="${fitnessUnit === u}">${u}</button>`
              )
              .join("")}
          </div>
          <p class="help-text">Sets load units for workouts and bodyweight.</p>
        </div>

        <div class="profile-field">
          <p class="profile-field-label" id="fitness-level-label">Level</p>
          <div class="segment" role="group" aria-labelledby="fitness-level-label">
            ${EXPERIENCE_LEVELS.map(
              (l) =>
                `<button type="button" class="segment-btn ${fitnessLevel === l.id ? "is-active accent" : ""}" data-action="set-fitness-level" data-level="${l.id}" aria-pressed="${fitnessLevel === l.id}">${escapeHtml(l.label)}</button>`
            ).join("")}
          </div>
          <p class="help-text">Adjusts default exercise count and movement difficulty.</p>
        </div>

        <div class="profile-summary-row">
          <div class="min-w-0">
            <p class="profile-field-label">Equipment</p>
            <p class="profile-summary-value">${escapeHtml(equipmentSummary)}</p>
            <p class="help-text">Filters generated workouts to gear you have.</p>
          </div>
          <button type="button" class="btn shrink-0" data-action="open-fitness-prefs">Edit equipment</button>
        </div>

        <label class="profile-toggle-row">
          <span class="profile-toggle-copy">
            <span id="surface-train-label" class="profile-toggle-title">Train tab</span>
            <span id="surface-train-help" class="help-text">Shows workout builder and session logs in navigation.</span>
          </span>
          <input type="checkbox" data-action="toggle-surface" data-surface="fitness" ${surfaces.fitness ? "checked" : ""} class="profile-checkbox" aria-labelledby="surface-train-label" aria-describedby="surface-train-help" />
        </label>
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-schedule">
        <h2 id="profile-heading-schedule" class="profile-section-title">Schedule</h2>

        <div class="profile-field">
          <p class="profile-field-label" id="build-days-label">Build days</p>
          <div class="profile-days" role="group" aria-labelledby="build-days-label">
            ${DAY_NAMES.map((dayName, idx) => {
              const on = buildDays.includes(idx);
              const lockSole = on && soleBuildDay;
              return `<button type="button" class="chip profile-day-chip ${on ? "chip-build" : ""}" data-action="toggle-build-day" data-day="${idx}" aria-pressed="${on}" aria-label="${escapeHtml(DAY_NAMES_FULL[idx])}" ${lockSole ? 'disabled aria-describedby="build-days-hint"' : ""}>${escapeHtml(dayName)}</button>`;
            }).join("")}
          </div>
          <p class="profile-days-summary">${buildDays.length} build day${buildDays.length === 1 ? "" : "s"} · ${escapeHtml(buildDays.map((d) => DAY_NAMES[d]).join(", "))}</p>
          <p id="build-days-hint" class="help-text profile-hint-slot">${soleBuildDay ? "Keep at least one build day. Other days are maintain days." : "Other days are maintain days."}</p>
        </div>

        <label class="profile-toggle-row">
          <span class="profile-toggle-copy">
            <span id="catchup-label" class="profile-toggle-title">Yesterday catch-up</span>
            <span id="catchup-help" class="help-text">Lets you check yesterday's core blocks until midnight.</span>
          </span>
          <input type="checkbox" data-action="toggle-catchup" ${s.yesterdayCatchUp !== false ? "checked" : ""} class="profile-checkbox" aria-labelledby="catchup-label" aria-describedby="catchup-help" />
        </label>

        <label class="profile-toggle-row">
          <span class="profile-toggle-copy">
            <span id="reminders-label" class="profile-toggle-title">Block reminders</span>
            <span id="reminders-help" class="help-text">Needs an installed PWA on iOS. Not an OS alarm.</span>
          </span>
          <input type="checkbox" data-action="toggle-block-reminders" ${s.blockReminders ? "checked" : ""} class="profile-checkbox" aria-labelledby="reminders-label" aria-describedby="reminders-help" />
        </label>
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-challenge">
        <h2 id="profile-heading-challenge" class="profile-section-title">Challenge</h2>

        <div class="profile-challenge-head">
          <p class="display text-4xl" style="color:var(--build)">Day ${dayNum}/${length}</p>
          <p class="profile-challenge-meta">Status: ${escapeHtml(statusLabel)} · ${start ? `Started ${formatDisplayDate(start)}` : "Not started"}</p>
        </div>

<label class="profile-toggle-row profile-toggle-subtle">
          <span class="profile-toggle-copy">
            <span id="premium-beta-label" class="profile-toggle-title">Beta preview</span>
            <span id="premium-beta-help" class="help-text">Unlocks 90-day and custom lengths. Not a purchase.</span>
          </span>
          <input type="checkbox" data-action="toggle-premium-beta" ${s.premiumUnlocked ? "checked" : ""} class="profile-checkbox" aria-labelledby="premium-beta-label" aria-describedby="premium-beta-help" />
        </label>

        <div class="profile-field">
          <p class="profile-field-label" id="challenge-length-label">Length</p>
          <div class="segment" role="group" aria-labelledby="challenge-length-label">
            ${[7, 14, 30]
              .map(
                (d) =>
                  `<button type="button" class="segment-btn ${lengthChoice === d ? "is-active accent" : ""}" data-action="set-challenge-length" data-days="${d}" aria-pressed="${lengthChoice === d}">${d} Days</button>`
              )
              .join("")}
            ${
              premium
                ? `<button type="button" class="segment-btn ${lengthChoice === 90 ? "is-active accent" : ""}" data-action="set-challenge-length" data-days="90" aria-pressed="${lengthChoice === 90}">90 Days</button>`
                : `<button type="button" class="segment-btn challenge-length-locked" data-action="set-challenge-length" data-days="90" title="${escapeHtml(copy.challenge.locked90)}">90 Days · Beta</button>`
            }
          </div>
          <p class="help-text">Sets total days for your current run and final review.</p>
          ${
            premium
              ? `
          <form class="challenge-custom-row" data-action="set-custom-challenge-length">
            <label class="sr-only" for="profile-custom-days">${escapeHtml(copy.challenge.customLabel)}</label>
            <input class="input" id="profile-custom-days" type="number" inputmode="numeric" name="days" min="7" max="365" placeholder="e.g. 45" value="${isCustomLength ? lengthChoice : ""}" />
            <button type="submit" class="btn shrink-0 !text-xs">${copy.challenge.customSave}</button>
          </form>`
              : ""
          }
        </div>


        <div class="profile-subrule">
          <button type="button" class="review-head w-full !px-0" data-action="toggle-profile-day30" aria-expanded="${day30Open}">
            <div class="min-w-0 text-left">
              <p class="profile-field-label">Day ${length} review</p>
              <p class="help-text">Edit questions. Answer on Proof.</p>
            </div>
            <span class="chevron-rot ${day30Open ? "is-open" : ""}" aria-hidden="true">${icon("down", "h-5 w-5")}</span>
          </button>
          <div class="day30-body ${day30Open ? "is-open" : ""}">
            ${day30Open ? renderDay30Editor(state, { embedded: true }) : ""}
          </div>
        </div>
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-identity">
        <h2 id="profile-heading-identity" class="profile-section-title">Identity</h2>

        <form class="profile-form" data-action="profile-identity">
          <div class="profile-field">
            <div class="profile-field-head">
              <label class="profile-field-label" for="display-name">Display name <span class="field-req" aria-hidden="true">*</span></label>
              <span class="field-counter" data-counter-for="display-name">${String(s.displayName || "").length}/24</span>
            </div>
            <input class="input" id="display-name" name="displayName" maxlength="24" placeholder="Your name" value="${escapeHtml(s.displayName || "")}" required autocomplete="nickname" />
            <p class="help-text">Shown in your header and track list on this device.</p>
          </div>

          <div class="profile-field">
            <div class="profile-field-head">
              <label class="profile-field-label" for="bio">One-line positioning</label>
              <span class="field-counter" data-counter-for="bio">${String(s.bio || "").length}/140</span>
            </div>
            <textarea class="input min-h-[72px] py-3" id="bio" name="bio" maxlength="140" placeholder="What you're building">${escapeHtml(s.bio || "")}</textarea>
            <p class="help-text">Short line shown under your name.</p>
          </div>

          <div class="profile-field">
            <label class="profile-field-label" for="portfolio">Portfolio URL</label>
            <input class="input" id="portfolio" name="portfolioUrl" type="url" placeholder="https://..." value="${escapeHtml(s.portfolioUrl || "")}" />
          </div>

          <div class="profile-field">
            <label class="profile-field-label" for="linkedin">LinkedIn URL</label>
            <input class="input" id="linkedin" name="linkedinUrl" type="url" placeholder="https://..." value="${escapeHtml(s.linkedinUrl || "")}" />
            <p class="help-text">Optional links saved locally with your track.</p>
          </div>

          <div class="profile-hint-slot">
            <p class="form-missing-hint" data-missing-hint ${rawDisplayName ? "hidden" : ""}>Enter a display name to save.</p>
          </div>

          <button class="btn btn-primary w-full" type="submit" ${rawDisplayName ? "" : "disabled"}>Save identity</button>
        </form>
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-tracks">
        <h2 id="profile-heading-tracks" class="profile-section-title">Tracks</h2>

        <div class="profile-section-intro">
          <p class="help-text">On-device profiles. Separate schedules, logs, and streaks.</p>
          ${atProfileCap ? `<p class="help-text shrink-0">${profiles.length}/${MAX_PROFILES}</p>` : ""}
        </div>

        <div class="profile-track-list">
          ${trackRows || `<p class="help-text">One track loaded.</p>`}
        </div>

        ${
          !canDelete && profiles.length > 0
            ? `<p id="sole-profile-delete-reason" class="form-missing-hint">At least one profile is required. Add another track to remove this one.</p>`
            : ""
        }

        ${
          atProfileCap
            ? `<p class="help-text">Track limit reached (${profiles.length}/${MAX_PROFILES}). Remove a track to add another.</p>`
            : `<div class="profile-action-row">
                <button type="button" class="btn" data-action="create-profile" data-kind="blank">Add track</button>
                <button type="button" class="btn" data-action="create-profile" data-kind="marco">Add sample profile</button>
              </div>`
        }
      </section>

      <section class="profile-section" aria-labelledby="profile-heading-privacy-data">
        <h2 id="profile-heading-privacy-data" class="profile-section-title">Privacy &amp; data</h2>

        <p class="help-text">Local-first storage on this device. Vercel Analytics pageviews only. No account.</p>
        ${
          guestId
            ? `<p class="help-text">Guest session: <strong>${escapeHtml(guestId)}</strong> · isolated on this device.</p>`
            : ""
        }
        <button type="button" class="btn w-full" data-action="open-privacy">Privacy &amp; local data</button>

        ${
          stale
            ? `<div class="banner banner-warn" role="status">
                No fresh export in ${since == null ? `${BACKUP_STALE_DAYS}+` : since} day${since === 1 ? "" : "s"}. Last backup: ${escapeHtml(lastLabel)}. A backup file is the only copy if this device is lost.
              </div>`
            : `<p class="help-text">Last export: ${escapeHtml(lastLabel)}. Device wipe removes local data unless exported.</p>`
        }

        <div class="profile-action-row">
          <button type="button" class="btn ${stale ? "btn-primary" : ""}" data-action="export-backup">Export JSON</button>
          <label class="btn cursor-pointer">Import JSON<input type="file" accept="application/json,.json" class="sr-only" data-action="import-backup" /></label>
          <button type="button" class="btn" data-action="reset-seed">Reset templates</button>
        </div>
        <p class="help-text">Export saves a local backup file. Import replaces tracks here. Reset templates restores default schedule blocks.</p>
      </section>

      <section class="profile-section profile-section-danger" aria-labelledby="profile-heading-danger">
        <h2 id="profile-heading-danger" class="profile-section-title profile-section-title-danger">Danger</h2>

        <p class="help-text">Wipe and restart tools. Export a JSON backup first if your streak matters.</p>
        ${stale ? `<p class="help-text" style="color:var(--maintain)">Export first. Reset cannot be undone on-device.</p>` : ""}

        <div class="profile-danger-actions">
          <button type="button" class="btn w-full" data-action="open-restart-onboarding">Restart from onboarding</button>
          <button type="button" class="btn btn-danger w-full" data-action="open-reset">Reset app</button>
        </div>
      </section>
    </section>
  `;
}

export function renderProfileEditorModal(ui, profiles = []) {
  const draft = ui.editingProfile || { id: "", displayName: "" };
  const nameVal = String(draft.displayName || "");
  const canSave = nameVal.trim().length > 0;
  const meta = profiles.find((p) => p.id === draft.id);
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-profile-editor" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-profile-editor" class="display text-3xl">Edit profile</h2>
          <p class="mt-1 text-sm" style="color:var(--mute)">${escapeHtml(meta?.preset === "marco" ? "sample" : meta?.preset || "local")} track · on-device only</p>
        </div>
        <form class="modal-form" data-action="save-profile">
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-3">
            <input type="hidden" name="id" value="${escapeHtml(draft.id || "")}" />
            <div>
              <div class="mb-1 flex items-center justify-between gap-2">
                <label class="block help-text" for="profile-name">Display name <span class="field-req" aria-hidden="true">*</span></label>
                <span class="field-counter" data-counter-for="profile-name">${nameVal.length}/24</span>
              </div>
              <input class="input" id="profile-name" name="displayName" required maxlength="24" placeholder="Profile name" value="${escapeHtml(nameVal)}" autocomplete="nickname" />
            </div>
          </div>
          <div class="modal-footer">
            <p class="form-missing-hint modal-hint-slot" data-missing-hint ${canSave ? "hidden" : ""}>Enter a display name to save.</p>
            <div class="modal-footer-row">
              <button type="button" class="btn" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary" ${canSave ? "" : "disabled"}>Save</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderDeleteProfileModal(ui) {
  const draft = ui.deletingProfile || { id: "", displayName: "" };
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-delete-profile" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-delete-profile" class="display text-3xl">Remove profile?</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-2">
          <p class="text-sm" style="color:var(--mute)">
            Deletes <strong>${escapeHtml(draft.displayName || "this profile")}</strong> and its local data on this device. Undo will be available briefly after removing.
          </p>
        </div>
        <div class="modal-footer">
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-danger" data-action="confirm-delete-profile" data-id="${escapeHtml(draft.id || "")}">Remove</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderImportPreviewModal(ui, profiles = []) {
  const imp = ui?.pendingImport;
  if (!imp) return "";
  const names = (imp.profileNames || []).join(", ") || "Untitled track";
  const currentNames = profiles.map((p) => p.displayName).join(", ") || "Current track";
  return `
    <div class="modal-backdrop modal-enter">
      <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-import-preview" data-stop>
        <div class="modal-head">
          <p class="eyebrow" style="color:var(--maintain)">Backup import</p>
          <h2 id="modal-title-import-preview" class="display text-3xl mt-1">Replace current data?</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-2">
          <p class="text-sm" style="color:var(--text-soft)">Importing replaces the tracks on this device (${escapeHtml(currentNames)}).</p>
          <div class="mt-4 panel-quiet space-y-1.5 text-sm">
            <p class="help-text font-semibold">Incoming backup (v${escapeHtml(imp.version)})</p>
            <p>${escapeHtml(imp.profileCount)} track${imp.profileCount === 1 ? "" : "s"}: <strong>${escapeHtml(names)}</strong></p>
            <p style="color:var(--text-soft)">${imp.completionDays} days with checks · ${imp.workouts} workouts</p>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn w-full" data-action="export-backup">Export current data first</button>
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="confirm-import-backup">Replace with backup</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderResetConfirmModal(state) {
  const stale = isBackupNagEligible(state);
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-reset-confirm" data-stop tabindex="-1">
        <div class="modal-head">
          <h2 id="modal-title-reset-confirm" class="display text-3xl">Reset everything?</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-2">
          <p class="text-sm" style="color:var(--mute)">This clears streak history, workouts, schedule blocks, and review answers on this device. Cannot be undone unless you export a backup first.</p>
          ${stale ? `<p class="mt-2 text-sm banner banner-warn">No recent export on file. Export JSON first if you want a way back.</p>` : ""}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn w-full" data-action="export-backup">Export JSON first</button>
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-danger" data-action="confirm-reset">Reset app</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderRestartOnboardingModal(state) {
  const stale = isBackupNagEligible(state);
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-restart-onboarding" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-restart-onboarding" class="display text-3xl">Start from onboarding?</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-2">
          <p class="text-sm" style="color:var(--mute)">
            Wipes saved data on this device and opens setup so you can start a fresh track. Cannot be undone unless you export a backup first.
          </p>
          ${stale ? `<p class="mt-2 text-sm banner banner-warn">No recent export. Export JSON first if you need your streak back.</p>` : ""}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn w-full" data-action="export-backup">Export JSON first</button>
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="confirm-restart-onboarding">Restart</button>
          </div>
        </div>
      </div>
    </div>
  `;
}
