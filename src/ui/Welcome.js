import { escapeHtml, primaryBtn, icon } from "./dom.js";
import { DAY_NAMES, defaultBuildDays } from "../schedule.js";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  countExercisesForEquipment,
  defaultFitnessSettings,
  normalizeExperienceLevel,
} from "../fitness.js";

const BUILD_DEFAULT = defaultBuildDays();
export const WELCOME_NAME_MAX = 24;
export const ONBOARDING_TOTAL_STEPS = 3;

function renderChoiceTile({ label, detail, selected, action, dataAttrs = "" }) {
  return `
    <button type="button" class="choice-tile ${selected ? "is-selected" : ""}" data-action="${escapeHtml(action)}" ${dataAttrs} aria-pressed="${selected}">
      <span class="min-w-0 flex-1 text-left">
        <span class="block text-sm ${selected ? "font-bold" : "font-semibold"}">${escapeHtml(label)}</span>
        ${detail ? `<span class="block text-xs mt-0.5 choice-tile-detail">${escapeHtml(detail)}</span>` : ""}
      </span>
    </button>`;
}

function renderOnboardingHeader(step, { backAction, backStep = "", skipAction, skipStep, skipLabel = "Skip", skipTitle = "" }) {
  const pct = Math.round((step / ONBOARDING_TOTAL_STEPS) * 100);
  return `
    <div class="onboarding-top shrink-0">
      <div class="flex items-center justify-between gap-2">
        <button type="button" class="btn !min-h-11 !px-3 gap-1.5" data-action="${escapeHtml(backAction)}" ${backStep ? `data-step="${escapeHtml(backStep)}"` : ""}>${icon("left", "h-4 w-4")} Back</button>
        <span class="onboarding-step-label">Step ${step} of ${ONBOARDING_TOTAL_STEPS}</span>
        <button type="button" class="btn btn-ghost !min-h-11 !px-3" data-action="${escapeHtml(skipAction)}" data-step="${escapeHtml(skipStep)}"${skipTitle ? ` title="${escapeHtml(skipTitle)}"` : ""}>${escapeHtml(skipLabel)}</button>
      </div>
      <div class="onboarding-progress-rail mt-3" role="progressbar" aria-valuenow="${step}" aria-valuemin="1" aria-valuemax="${ONBOARDING_TOTAL_STEPS}" aria-label="Onboarding progress">
        <div class="onboarding-progress-fill" style="width:${pct}%"></div>
      </div>
    </div>`;
}

export function renderStrangerEntry() {
  return `
    <section class="entry-shell" data-region="stranger-entry">
      <div class="entry-grid">
        <div class="entry-hero">
          <p class="eyebrow" style="color:var(--build)">Locked-In · Proof, not vibes</p>
          <h1 class="display entry-title">One next block. Check it. Seal the day.</h1>
          <p class="entry-subcopy">See your next core block, tap Check, and seal the day when core is done. Track workouts on the same rhythm.</p>
          <div class="entry-actions">
            <button type="button" class="btn btn-primary w-full" data-action="welcome-demo">See a sample day</button>
            <button type="button" class="btn w-full" data-action="welcome-start-setup">Start my day</button>
            <button type="button" class="btn w-full" data-action="welcome-just-start">Just start me</button>
          </div>
          <p class="entry-trust">No account. Data stays on this device. Sample day is clearly labeled.</p>
          <div>
            <button type="button" class="text-link !w-auto !justify-start" data-action="open-privacy">Privacy &amp; data</button>
          </div>
        </div>
        <aside class="entry-preview-card panel" aria-label="How a day locks example">
          <p class="eyebrow mb-3">How a day locks · Example</p>
          <ol class="entry-step-list">
            <li>
              <span class="entry-step-num">01</span>
              <div>
                <p class="text-sm font-semibold">Next core block</p>
                <p class="text-xs mt-0.5" style="color:var(--text-soft)">One decision at a time. Soft tasks never break the streak.</p>
              </div>
            </li>
            <li>
              <span class="entry-step-num">02</span>
              <div>
                <p class="text-sm font-semibold">Tap Check</p>
                <p class="text-xs mt-0.5" style="color:var(--text-soft)">Advance through core blocks in chronological order.</p>
              </div>
            </li>
            <li>
              <span class="entry-step-num">03</span>
              <div>
                <p class="text-sm font-semibold">Seal the day</p>
                <p class="text-xs mt-0.5" style="color:var(--text-soft)">Finish every core block to lock today's proof.</p>
              </div>
            </li>
          </ol>
          <div class="entry-demo-list mt-4" aria-hidden="true">
            <div class="entry-demo-row is-done">
              <span class="check is-done">${icon("check", "h-4 w-4")}</span>
              <span class="min-w-0 flex-1 text-sm font-semibold">7a · Wake + move · core</span>
            </div>
            <div class="entry-demo-row is-next">
              <span class="check"></span>
              <span class="min-w-0 flex-1 text-sm font-semibold">9a · Deep work · core</span>
              <span class="entry-demo-next">Next</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  `;
}

export function renderWelcomeModal(ui, state) {
  const step = Math.min(ONBOARDING_TOTAL_STEPS, Math.max(1, Number(ui.welcomeStep) || 1));
  const name = String(ui.welcomeName || "");
  const focus = ui.welcomeFocus || null;
  const appMode = ui.welcomeAppMode || "simple";
  const buildDays = Array.isArray(ui.setupBuildDays) ? ui.setupBuildDays : BUILD_DEFAULT;
  const blockPreset = ui.setupBlockPreset || "morning";
  const length = Number(ui.welcomeChallengeLength || state?.settings?.challengeLength || 30);
  const premium = Boolean(state?.settings?.premiumUnlocked);
  const allEquipmentIds = EQUIPMENT_OPTIONS.map((opt) => opt.id);
  const coachEquipment = Array.isArray(ui.welcomeEquipment)
    ? ui.welcomeEquipment
    : defaultFitnessSettings().equipmentAvailable;
  const isBwOnly = coachEquipment.length === 1 && coachEquipment[0] === "bodyweight";
  const isFullGym =
    coachEquipment.length === allEquipmentIds.length &&
    allEquipmentIds.every((id) => coachEquipment.includes(id));
  const matchCount = countExercisesForEquipment(coachEquipment);

  if (step === 1) {
    const focusOk = Boolean(focus);
    return `
      <div class="modal-backdrop modal-enter" data-stop>
        <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-welcome-1">
          <div class="modal-head">
            ${renderOnboardingHeader(1, {
              backAction: "welcome-back-entry",
              skipAction: "welcome-skip-step",
              skipStep: "2",
              skipLabel: "Skip · use Both",
              skipTitle: "Continue using Both focus",
            })}
            <h2 id="modal-title-welcome-1" class="display text-4xl mt-3">What are you locking in?</h2>
          </div>
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-4">
            <div>
              <div class="mb-1.5 flex items-center justify-between gap-2">
                <label class="block text-sm font-semibold" style="color:var(--text-soft)" for="welcome-name">Name (optional)</label>
                <span class="field-counter" data-counter-for="welcome-name">${name.length}/${WELCOME_NAME_MAX}</span>
              </div>
              <input class="input" id="welcome-name" name="displayName" maxlength="${WELCOME_NAME_MAX}" placeholder="e.g. Alex" value="${escapeHtml(name)}" autocomplete="nickname" data-action="welcome-name-input" />
            </div>
            <div class="space-y-2" role="group" aria-label="Starting focus">
              ${[
                { id: "schedule", label: "Schedule", detail: "Daily blocks + streak" },
                { id: "fitness", label: "Fitness", detail: "Workouts and sets" },
                { id: "both", label: "Both", detail: "Blocks plus training" },
              ]
                .map((opt) =>
                  renderChoiceTile({
                    ...opt,
                    selected: focus === opt.id,
                    action: "welcome-focus-pick",
                    dataAttrs: `data-focus="${escapeHtml(opt.id)}"`,
                  })
                )
                .join("")}
            </div>
          </div>
          <div class="modal-footer">
            ${primaryBtn("Continue to your week", { disabled: !focusOk, className: "w-full", attrs: 'data-action="welcome-next" data-step="2"' })}
            <p class="form-missing-hint text-center modal-hint-slot">${!focusOk ? "Pick one, or Skip to use Both." : ""}</p>
          </div>
        </div>
      </div>
    `;
  }

  if (step === 2) {
    const buildDaysOk = buildDays.length > 0;
    return `
      <div class="modal-backdrop modal-enter" data-stop>
        <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-welcome-2">
          <div class="modal-head">
            ${renderOnboardingHeader(2, {
              backAction: "welcome-back",
              backStep: "1",
              skipAction: "welcome-skip-step",
              skipStep: "3",
              skipLabel: "Skip · keep these days",
              skipTitle: "Continue with the selected build days",
            })}
            <h2 id="modal-title-welcome-2" class="display text-4xl mt-3">Shape your week</h2>
          </div>
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-4">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide mb-2" style="color:var(--mute)">Build days</p>
              <div class="flex flex-wrap gap-2" role="group" aria-label="Build days">
                ${DAY_NAMES.map((dayName, idx) => {
                  const on = buildDays.includes(idx);
                  return `<button type="button" class="chip ${on ? "chip-build" : ""}" data-action="welcome-toggle-build-day" data-day="${idx}" aria-pressed="${on}">${escapeHtml(dayName)}</button>`;
                }).join("")}
              </div>
              <p class="mt-2 help-text">Build days: heavier push. Rest days: lighter, still seal.</p>
            </div>
            <div class="space-y-2" role="group" aria-label="Starter day template">
              <p class="text-xs font-semibold uppercase tracking-wide" style="color:var(--mute)">Starter day</p>
              <div class="welcome-preset-grid">
                ${[
                  { id: "morning", label: "Morning focus", detail: "Wake, deep work, admin, wind down" },
                  { id: "afternoon", label: "Afternoon grind", detail: "Plan, main work, outreach, recovery" },
                  { id: "evening", label: "Evening builder", detail: "Day job, side project, workout, shutdown" },
                  { id: "student", label: "Classes + study", detail: "Classes, study session, assignments, prep" },
                ]
                  .map((p) =>
                    renderChoiceTile({
                      ...p,
                      selected: blockPreset === p.id,
                      action: "welcome-block-preset-tile",
                      dataAttrs: `data-preset="${escapeHtml(p.id)}"`,
                    })
                  )
                  .join("")}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            ${primaryBtn(focus === "schedule" ? "Continue to length" : "Continue to gear + length", { disabled: !buildDaysOk, className: "w-full", attrs: 'data-action="welcome-next" data-step="3"' })}
            <p class="form-missing-hint text-center modal-hint-slot">${!buildDaysOk ? "Pick at least one build day." : ""}</p>
          </div>
        </div>
      </div>
    `;
  }

  const isScheduleOnly = focus === "schedule";
  const equipmentOk = isScheduleOnly || coachEquipment.length > 0;
  const level = normalizeExperienceLevel(ui.welcomeFitnessLevel || state?.fitnessSettings?.experienceLevel || "beginner");
  return `
    <div class="modal-backdrop modal-enter" data-stop>
      <div class="modal-sheet modal-scroll-body sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-welcome-3">
        <div class="modal-head">
          ${renderOnboardingHeader(3, {
            backAction: "welcome-back",
            backStep: "2",
            skipAction: "welcome-skip-step",
            skipStep: "finish",
            skipLabel: "Skip setup",
            skipTitle: "Finish setup with default settings",
          })}
          <h2 id="modal-title-welcome-3" class="display text-4xl mt-3">${isScheduleOnly ? "Track length" : "Gear and length"}</h2>
        </div>
        <div class="modal-scroll-inner scroll-touch modal-body mt-4 space-y-4">
          ${isScheduleOnly ? "" : `
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide mb-2" style="color:var(--mute)">Training level</p>
            <div class="segment" role="group" aria-label="Training level">
              ${EXPERIENCE_LEVELS.map(
                (l) =>
                  `<button type="button" class="segment-btn ${level === l.id ? "is-active accent" : ""}" data-action="welcome-fitness-level" data-level="${l.id}" aria-pressed="${level === l.id}">${escapeHtml(l.label)}</button>`
              ).join("")}
            </div>
          </div>
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <p class="text-xs font-semibold uppercase tracking-wide" style="color:var(--mute)">Equipment</p>
              <span class="help-text">${matchCount} exercises match</span>
            </div>
            <div class="flex gap-2 mb-2">
              <button type="button" class="btn equipment-preset-btn flex-1 !min-h-11 !text-xs ${isBwOnly ? "is-selected" : ""}" data-action="welcome-equipment-preset" data-preset="bodyweight" aria-pressed="${isBwOnly}">Bodyweight only</button>
              <button type="button" class="btn equipment-preset-btn flex-1 !min-h-11 !text-xs ${isFullGym ? "is-selected" : ""}" data-action="welcome-equipment-preset" data-preset="all" aria-pressed="${isFullGym}">Full gym</button>
            </div>
            <div class="flex flex-wrap gap-1.5" role="group" aria-label="Available equipment">
              ${EQUIPMENT_OPTIONS.map((opt) => {
                const on = coachEquipment.includes(opt.id);
                return `<button type="button" class="chip ${on ? "chip-build" : ""}" data-action="welcome-fitness-equipment" data-id="${escapeHtml(opt.id)}" aria-pressed="${on}">${escapeHtml(opt.label)}</button>`;
              }).join("")}
            </div>
          </div>`}
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide mb-2" style="color:var(--mute)">Track length</p>
            <div class="segment flex-wrap" role="group" aria-label="Track length">
              ${[7, 14, 30]
                .map(
                  (d) =>
                    `<button type="button" class="segment-btn ${length === d ? "is-active accent" : ""}" data-action="welcome-challenge-length" data-days="${d}" aria-pressed="${length === d}">${d} days</button>`
                )
                .join("")}
              ${
                premium
                  ? `<button type="button" class="segment-btn ${length === 90 ? "is-active accent" : ""}" data-action="welcome-challenge-length" data-days="90" aria-pressed="${length === 90}">90 days</button>`
                  : `<button type="button" class="segment-btn challenge-length-locked" data-action="welcome-challenge-length" data-days="90">90 days · Beta</button>`
              }
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide mb-2" style="color:var(--mute)">Tabs</p>
            <div class="segment" role="group" aria-label="Tabs">
              <button type="button" class="segment-btn ${appMode === "simple" ? "is-active accent" : ""}" data-action="welcome-app-mode" data-mode="simple" aria-pressed="${appMode === "simple"}">Simple · 4 tabs</button>
              <button type="button" class="segment-btn ${appMode === "full" ? "is-active accent" : ""}" data-action="welcome-app-mode" data-mode="full" aria-pressed="${appMode === "full"}">Full · adds Money</button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          ${primaryBtn("Start my track", { disabled: !equipmentOk, className: "w-full", attrs: 'data-action="welcome-finish"' })}
          <p class="form-missing-hint text-center modal-hint-slot">${!equipmentOk ? "Pick at least one equipment option." : ""}</p>
        </div>
      </div>
    </div>
  `;
}
