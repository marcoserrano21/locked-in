import { escapeHtml } from "../dom.js";
import {
  defaultFitnessSettings,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  normalizeExperienceLevel,
} from "../../fitness.js";
import { levelVolumeHint } from "../../fitness-plan.js";
import { renderMuscleGroupPicker, renderMusclePresetBar } from "./MuscleGroupPicker.js";

export function renderWorkoutBuilderModal(ui, state) {
  const selected = ui.selectedMuscleGroups || [];
  const count = selected.length;
  const settings = { ...defaultFitnessSettings(), ...(state.fitnessSettings || {}) };
  const level = normalizeExperienceLevel(settings.experienceLevel);
  const splitType = ["ppl", "ul", "calisthenics", "hiit"].includes(settings.splitType)
    ? settings.splitType
    : "ppl";
  const hint = levelVolumeHint(level, count || 1, splitType, settings.sessionMinutes || 60);
  const eqList = Array.isArray(settings.equipmentAvailable) ? settings.equipmentAvailable : [];
  const isBwOnly = eqList.length === 1 && eqList[0] === "bodyweight";
  const gearSummary = isBwOnly
    ? "Bodyweight only"
    : eqList.length >= EQUIPMENT_OPTIONS.length
      ? "Full gym"
      : `${eqList.length} gear item${eqList.length === 1 ? "" : "s"}`;
  const estMin = splitType === "hiit" ? Math.min(5, hint.max) : hint.min;
  const estMax = splitType === "hiit" ? Math.min(6, hint.max) : hint.max;
  const estRange = estMin === estMax ? `${estMin}` : `${estMin}-${estMax}`;
  const saveLabel = count ? `Save · ${count} muscle group${count === 1 ? "" : "s"}` : "Save";
  const title = splitType === "hiit" ? "Pick interval zones" : splitType === "calisthenics" ? "Pick calisthenics focus" : "Pick muscles";
  const subtitle = splitType === "hiit"
    ? "3-5 rounds · 20-45s work · short controlled recovery."
    : splitType === "calisthenics"
      ? "Bodyweight progressions and skill-first strength."
      : `${hint.label}.`;

  return `
    <div class="modal-backdrop modal-enter">
      <div class="modal-sheet modal-scroll-body workout-builder-modal sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-workout-builder" data-stop>
        <div class="modal-head workout-builder-head">
          <div class="workout-builder-title-row">
            <button type="button" class="btn workout-builder-back !min-h-11 !px-4" data-action="workout-builder-back">Back</button>
            <div class="min-w-0">
              <h2 id="modal-title-workout-builder" class="display text-[1.75rem] leading-tight">${title}</h2>
              <p class="mt-1 text-sm" style="color:var(--mute)">${escapeHtml(subtitle)}</p>
            </div>
          </div>
          ${renderMusclePresetBar(ui)}
        </div>
        <div class="modal-scroll-inner scroll-touch modal-body mt-3 muscle-grid-scroll space-y-4">
          ${renderMuscleGroupPicker(ui, state, { presetsInHeader: true })}
          <div class="flex items-center justify-between gap-2">
            <p class="help-text">Gear: <strong style="color:var(--text-soft)">${escapeHtml(gearSummary)}</strong></p>
            <button type="button" class="btn !min-h-11 !px-3 !text-xs shrink-0" data-action="workout-builder-change-gear">Change gear</button>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide mb-1.5" style="color:var(--mute)">Level</p>
            <div class="segment" role="group" aria-label="Training level">
              ${EXPERIENCE_LEVELS.map(
                (l) =>
                  `<button type="button" class="segment-btn ${level === l.id ? "is-active accent" : ""}" data-action="set-fitness-level" data-level="${l.id}" aria-pressed="${level === l.id}">${escapeHtml(l.label)}</button>`
              ).join("")}
            </div>
          </div>
        </div>
        <div class="modal-footer workout-builder-footer">
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="save-workout-plan" ${count ? "" : "disabled"}>
              ${escapeHtml(saveLabel)}
            </button>
          </div>
          ${
            count
              ? `<p class="help-text text-center modal-hint-slot">Builds ${estRange} exercises across your selected group${count === 1 ? "" : "s"}.</p>`
              : `<p class="form-missing-hint text-center modal-hint-slot">Pick at least one muscle group to build.</p>`
          }
          <button type="button" class="btn btn-ghost w-full !min-h-11 !text-xs" style="color:var(--mute)" data-action="open-add-exercise-empty">Add single exercise instead</button>
        </div>
      </div>
    </div>
  `;
}
