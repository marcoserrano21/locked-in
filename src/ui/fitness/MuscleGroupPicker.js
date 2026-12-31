import {
  MAIN_MUSCLE_GROUPS,
  ACCESSORY_MUSCLE_GROUPS,
  MUSCLE_PRESETS,
  muscleLabel,
  musclesHitRecently,
  normalizeMuscleGroup,
} from "../../fitness.js";
import { escapeHtml } from "../dom.js";
import { renderInteractiveBodyMap, renderMuscleGridIcon } from "../MuscleMap.js";

const PRESET_BUTTONS = [
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "legs", label: "Legs" },
  { id: "upper", label: "Upper" },
  { id: "full", label: "Full" },
];

function matchesPreset(selected, presetIds = []) {
  if (!Array.isArray(selected) || selected.length !== presetIds.length) return false;
  const set = new Set(selected);
  return presetIds.every((id) => set.has(id));
}

function matchesQuery(group, normQuery) {
  if (!normQuery) return true;
  const label = String(group.label || "").toLowerCase();
  const id = String(group.id || "").toLowerCase().replace(/_/g, " ");
  return label.includes(normQuery) || id.includes(normQuery);
}

function renderGroupCell(group, selected, hit, visible) {
  const active = selected.includes(group.id);
  const recent = hit.has(normalizeMuscleGroup(group.id));
  return `
    <button type="button"
      class="muscle-pick-cell ${active ? "is-selected" : ""}"
      data-action="toggle-muscle-group"
      data-group="${escapeHtml(group.id)}"
      data-pick-source="cell"
      aria-pressed="${active}"
      ${visible ? "" : "hidden"}>
      <div class="muscle-pick-icon">${renderMuscleGridIcon(group.id)}</div>
      <span class="muscle-pick-label">${escapeHtml(group.label)}</span>
      ${recent ? `<span class="muscle-pick-hint">recent</span>` : ""}
    </button>`;
}

export function renderMusclePresetBar(ui) {
  const selected = ui.selectedMuscleGroups || [];
  return `
        <div class="segment muscle-preset-segment" role="group" aria-label="Muscle presets">
          ${PRESET_BUTTONS.map((p) => {
            const active = matchesPreset(selected, MUSCLE_PRESETS[p.id] || []);
            return `<button type="button" class="segment-btn ${active ? "is-active accent" : ""}" data-action="muscle-preset" data-preset="${p.id}" aria-pressed="${active}">${escapeHtml(p.label)}</button>`;
          }).join("")}
        </div>`;
}

export function renderMuscleGroupPicker(ui, state, { presetsInHeader = false } = {}) {
  const selected = ui.selectedMuscleGroups || [];
  const selectedCount = selected.length;
  const query = String(ui.muscleSearch || "");
  const normQuery = query.trim().toLowerCase().replace(/_/g, " ");
  const hit = musclesHitRecently(state.fitnessLog || [], 2);
  const side = ui.muscleMapSide === "back" ? "back" : "front";
  const summaryText =
    selectedCount > 0
      ? `${selectedCount} selected: ${selected.map((id) => muscleLabel(id)).join(", ")}`
      : "None selected";

  const mainVisibleCount = MAIN_MUSCLE_GROUPS.filter((g) => matchesQuery(g, normQuery)).length;
  const accVisibleCount = ACCESSORY_MUSCLE_GROUPS.filter((g) => matchesQuery(g, normQuery)).length;
  const totalVisible = mainVisibleCount + accVisibleCount;

  return `
    <div class="muscle-picker space-y-4" id="muscle-picker-top">
      <div class="muscle-picker-toolbar">
        <div class="muscle-toolbar-search-row">
          <input
            type="search"
            id="muscle-search"
            class="input muscle-search-input"
            data-action="muscle-search"
            value="${escapeHtml(query)}"
            placeholder="Search muscles"
            aria-label="Search muscle groups"
            autocomplete="off"
          />
          <button type="button" class="btn muscle-clear-btn shrink-0" data-action="muscle-clear-all">Clear all</button>
        </div>
        ${presetsInHeader ? "" : renderMusclePresetBar(ui)}
        <p class="muscle-selected-summary" aria-live="polite" title="${escapeHtml(summaryText)}">
          <span class="muscle-selected-summary-text">${escapeHtml(summaryText)}</span>
        </p>
      </div>
      <div class="muscle-body-panel">
        <div class="segment" role="group" aria-label="Body view">
          <button type="button" class="segment-btn ${side === "front" ? "is-active accent" : ""}" data-action="muscle-map-side" data-side="front" aria-pressed="${side === "front"}">Front</button>
          <button type="button" class="segment-btn ${side === "back" ? "is-active accent" : ""}" data-action="muscle-map-side" data-side="back" aria-pressed="${side === "back"}">Back</button>
        </div>
        <div class="muscle-body-stage mt-3">
          ${renderInteractiveBodyMap(selected, side)}
        </div>
        <p class="mt-2 text-center help-text">${side === "front" ? "Tap a region to add or remove it. Calves live on Back." : "Tap a region to add or remove it."}</p>
        <!-- Reserved chip slot: always rendered at one fixed row height
             (CSS) with internal horizontal scroll, so selecting or
             deselecting any number of groups (0-16) never shifts the
             cells below. Chips stay reachable by swipe and by tabbing. -->
        <div class="muscle-selected-row mt-3 flex flex-nowrap justify-start gap-1.5" role="group" aria-label="Selected muscle groups">${selected
          .map(
            (id) =>
              `<button type="button" class="chip chip-build" data-action="toggle-muscle-group" data-group="${escapeHtml(id)}" data-pick-source="chip" aria-pressed="true" aria-label="Remove ${escapeHtml(id.replace(/_/g, " "))}">${escapeHtml(id.replace(/_/g, " "))}</button>`
          )
          .join("")}</div>
      </div>
      <div class="muscle-section" ${mainVisibleCount > 0 ? "" : "hidden"}>
        <p class="muscle-section-label">Main muscle groups</p>
        <div class="muscle-pick-grid">
          ${MAIN_MUSCLE_GROUPS.map((g) => renderGroupCell(g, selected, hit, matchesQuery(g, normQuery))).join("")}
        </div>
      </div>
      <div class="muscle-section" ${accVisibleCount > 0 ? "" : "hidden"}>
        <p class="muscle-section-label">Accessory muscle groups</p>
        <div class="muscle-pick-grid">
          ${ACCESSORY_MUSCLE_GROUPS.map((g) => renderGroupCell(g, selected, hit, matchesQuery(g, normQuery))).join("")}
        </div>
      </div>
      <p class="muscle-search-empty help-text text-center" ${totalVisible > 0 ? "hidden" : ""}>No muscle groups match '${escapeHtml(query.trim())}'.</p>
    </div>
  `;
}
